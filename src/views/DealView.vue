<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { mdiClose, mdiUndo } from '@mdi/js';
import { deckSize } from '@/domain/deck';
import { ROLES, getRole } from '@/domain/roles';
import { useGame } from '@/store/game';
import BottomBar from '@/components/BottomBar.vue';
import PageBar from '@/components/PageBar.vue';
import RoleTile from '@/components/RoleTile.vue';

const router = useRouter();
const {
  state, cardsLeft, dealCard, undoDeal, skipPlayer, finishDeal,
} = useGame();

if (!state.deal) router.replace({ name: 'home' });

const name = ref('');
const error = ref('');
const queue = computed(() => state.deal?.queue ?? []);
const assigned = computed(() => state.deal?.assigned ?? []);
const cards = computed(() => ROLES.filter(({ id }) => cardsLeft.value[id])
  .map(({ id }) => ({ id, count: cardsLeft.value[id] })));
const left = computed(() => deckSize(cardsLeft.value));

watch(() => queue.value[0], (next) => {
  name.value = next ?? '';
}, { immediate: true });

const deal = (roleId: string) => {
  const newName = (name.value ?? '').trim();
  if (!newName) error.value = 'Enter a name first';
  else if (assigned.value.some((card) => card.name === newName)) error.value = `${newName} already has a card`;
  else {
    error.value = '';
    dealCard(newName, roleId);
    name.value = queue.value[0] ?? '';
  }
};

const start = async () => {
  await router.push({ name: 'home' });
  finishDeal();
};
</script>

<template>
  <PageBar title="Who has which card?">
    <v-btn
      variant="text"
      :to="{ name: 'deck-builder' }"
    >
      Edit deck
    </v-btn>
  </PageBar>
  <v-main>
    <div class="page">
      <template v-if="cards.length">
        <v-text-field
          v-model="name"
          label="Player name"
          clearable
          autocomplete="off"
          autocapitalize="words"
          :error-messages="error"
        />
        <div
          v-if="queue.length"
          class="d-flex flex-wrap ga-2 mt-3"
        >
          <v-chip
            v-for="queued in queue"
            :key="queued"
            size="large"
            :color="queued === name ? 'primary' : undefined"
            :variant="queued === name ? 'flat' : 'tonal'"
            closable
            :close-icon="mdiClose"
            :close-label="`${queued} is not playing`"
            @click="name = queued"
            @click:close="skipPlayer(queued)"
          >
            {{ queued }}
          </v-chip>
        </div>
        <h2 class="section-title">
          {{ name ? `Which card does ${name} have?` : 'Then tap their card' }}
        </h2>
        <div class="deal-grid">
          <RoleTile
            v-for="card in cards"
            :key="card.id"
            :role-id="card.id"
            :count="card.count"
            @pick="deal"
          />
        </div>
      </template>
      <p
        v-else
        class="text-center py-6"
      >
        Every card has a player. You’re ready to start.
      </p>

      <template v-if="assigned.length">
        <h2 class="section-title">
          Dealt
        </h2>
        <ul class="plain-list">
          <li
            v-for="(card, index) in assigned"
            :key="card.name"
            class="d-flex align-center"
          >
            <span class="flex-grow-1">
              {{ getRole(card.roleId).emoji }} <strong>{{ card.name }}</strong>,
              {{ getRole(card.roleId).name }}
            </span>
            <v-btn
              :icon="mdiUndo"
              variant="text"
              size="44"
              :aria-label="`Take back ${card.name}’s card`"
              @click="undoDeal(index)"
            />
          </li>
        </ul>
      </template>
    </div>
  </v-main>
  <BottomBar>
    <v-btn
      block
      color="primary"
      size="large"
      :disabled="!assigned.length"
      @click="start"
    >
      {{ left ? `Start with ${left} cards left over` : 'Start the game' }}
    </v-btn>
  </BottomBar>
</template>

<style scoped>
.deal-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 8px;
}
</style>
