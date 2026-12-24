<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { mdiChevronLeft, mdiChevronRight } from '@mdi/js';
import { decodeDeck, deckSize } from '@/domain/deck';
import {
  ROLES, TEAMS, getRole, teamColor,
} from '@/domain/roles';
import SheetPanel from '@/components/SheetPanel.vue';

const route = useRoute();
const deck = computed(() => decodeDeck(String(route.query.cards ?? '')));
const size = computed(() => deckSize(deck.value.cards));

const groups = computed(() => TEAMS.map((team) => {
  const roles = ROLES.filter((item) => item.team === team.id && deck.value.cards[item.id]);
  return {
    ...team,
    roles: roles.map((role) => ({ role, count: deck.value.cards[role.id] })),
    count: roles.reduce((total, { id }) => total + deck.value.cards[id], 0),
  };
}).filter(({ count }) => count));

const orderedIds = computed(() => (
  groups.value.flatMap(({ roles }) => roles.map(({ role }) => role.id))
));
const openId = ref('');
const open = computed({
  get: () => Boolean(openId.value),
  set: (isOpen) => {
    if (!isOpen) openId.value = '';
  },
});
const role = computed(() => getRole(openId.value));
const position = computed(() => orderedIds.value.indexOf(openId.value));

const nightText = computed(() => {
  const { night, wakesWith } = role.value;
  if (!night && !wakesWith) return 'You sleep all night.';
  if (night?.firstNightOnly) return 'You wake up on the first night only.';
  if (night?.onlyAfterDeathOf) return `You wake up once the ${getRole(night.onlyAfterDeathOf).name} is gone.`;
  return wakesWith ? 'You wake up every night with the werewolves.' : 'You wake up every night.';
});

const move = (offset: number) => {
  openId.value = orderedIds.value[position.value + offset];
};
</script>

<template>
  <v-app-bar
    color="bar"
    flat
  >
    <v-app-bar-title>What’s in the deck?</v-app-bar-title>
  </v-app-bar>
  <v-main>
    <div class="page">
      <div
        v-if="!size"
        class="text-center py-8"
      >
        <h1>No cards to show</h1>
        <p>Ask your moderator to show you the QR code again.</p>
      </div>
      <template v-else>
        <p class="intro">
          This game has <strong>{{ size }} cards</strong>. You get one of them.
          Tap any card to see what it does.
        </p>
        <v-expansion-panels class="my-4">
          <v-expansion-panel title="New here? How the game works">
            <v-expansion-panel-text>
              <ol class="rules">
                <li>Look at your card and keep it secret. Everybody belongs to a team.</li>
                <li>
                  At night, everybody closes their eyes. The moderator wakes some roles,
                  and the werewolves choose a victim.
                </li>
                <li>
                  During the day, everybody discusses who the werewolves are
                  and votes to eliminate somebody.
                </li>
                <li>Nights and days repeat until one team has won.</li>
              </ol>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>

        <section
          v-for="group in groups"
          :key="group.id"
        >
          <h2
            class="section-title"
            :class="`text-${group.color}`"
          >
            {{ group.label }} · {{ group.count }}
          </h2>
          <ul class="plain-list guide-list">
            <li
              v-for="item in group.roles"
              :key="item.role.id"
            >
              <button
                type="button"
                class="plain-button guide-card"
                data-testid="guide-card"
                @click="openId = item.role.id"
              >
                <span
                  class="guide-card__emoji"
                  aria-hidden="true"
                >{{ item.role.emoji }}</span>
                <span class="guide-card__text">
                  <strong>{{ item.role.name }}</strong>
                  <span>{{ item.role.summary }}</span>
                </span>
                <span
                  v-if="item.count > 1"
                  class="guide-card__count"
                >×{{ item.count }}</span>
              </button>
            </li>
          </ul>
        </section>
        <p
          v-if="deck.unknown.length"
          class="mt-4"
        >
          Some cards in this link aren’t recognised. Ask your moderator about them.
        </p>
      </template>
    </div>
  </v-main>

  <SheetPanel
    v-model="open"
    :title="role.name"
  >
    <div
      class="detail"
      data-testid="role-detail"
    >
      <div
        class="detail__emoji"
        aria-hidden="true"
      >
        {{ role.emoji }}
      </div>
      <p :class="`text-${teamColor(role.team)}`">
        <strong>{{ TEAMS.find(({ id }) => id === role.team)?.label }}</strong>
      </p>
      <h3 class="section-title">
        What you do
      </h3>
      <p>{{ role.details }}</p>
      <h3 class="section-title">
        At night
      </h3>
      <p>{{ nightText }}</p>
      <h3 class="section-title">
        You win when
      </h3>
      <p>{{ role.winsWhen }}</p>
      <v-alert
        v-if="role.houseRule"
        type="info"
        variant="tonal"
        class="mt-4"
      >
        Rules for this card vary. Check with your moderator.
      </v-alert>
    </div>
    <template #actions>
      <div class="d-flex pa-3">
        <v-btn
          :prepend-icon="mdiChevronLeft"
          :disabled="position <= 0"
          @click="move(-1)"
        >
          Previous
        </v-btn>
        <v-spacer />
        <v-btn
          :append-icon="mdiChevronRight"
          :disabled="position >= orderedIds.length - 1"
          @click="move(1)"
        >
          Next
        </v-btn>
      </div>
    </template>
  </SheetPanel>
</template>

<style scoped>
.intro {
  font-size: 1.1rem;
}

.rules {
  padding-left: 20px;
}

.rules li + li {
  margin-top: 8px;
}

.guide-list {
  display: grid;
  gap: 8px;
}

.guide-card {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 64px;
  padding: 10px 14px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.2);
  border-radius: 12px;
  text-align: left;
}

.guide-card:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
}

.guide-card__emoji {
  font-size: 1.8rem;
}

.guide-card__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.guide-card__count {
  font-size: 1.1rem;
  font-weight: 700;
}

.detail__emoji {
  font-size: 4rem;
  text-align: center;
}
</style>
