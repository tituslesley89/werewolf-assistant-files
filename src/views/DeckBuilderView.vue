<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  mdiMinus, mdiPlus, mdiQrcode, mdiShuffleVariant,
} from '@mdi/js';
import {
  MAX_PLAYERS, MIN_PLAYERS, addCard, balanceLabel, deckScore, deckSize, removeCard, wolfCount,
} from '@/domain/deck';
import { ROLES, getRole, teamColor } from '@/domain/roles';
import type { DeckCards } from '@/domain/types';
import { useGame } from '@/store/game';
import BottomBar from '@/components/BottomBar.vue';
import DeckQrSheet from '@/components/DeckQrSheet.vue';
import NextGameDialog from '@/components/NextGameDialog.vue';
import PageBar from '@/components/PageBar.vue';
import RolePicker from '@/components/RolePicker.vue';
import SheetPanel from '@/components/SheetPanel.vue';

const router = useRouter();
const {
  state, suggestDeck, setPlayerCount, startDeal,
} = useGame();
const { deck } = state;

const pickerOpen = ref(false);
const qrOpen = ref(false);
const nextGameOpen = ref(false);
const undoOpen = ref(false);
const previousCards = ref<DeckCards>({});
const change = ref('');

if (!deckSize(deck.cards)) {
  if (state.players.length) deck.playerCount = Math.max(MIN_PLAYERS, state.players.length);
  suggestDeck();
}

const size = computed(() => deckSize(deck.cards));
const score = computed(() => deckScore(deck.cards));
const difference = computed(() => size.value - deck.playerCount);
const cards = computed(() => ROLES.filter(({ id }) => deck.cards[id])
  .map((role) => ({ role, count: deck.cards[role.id] })));

const mismatch = computed(() => {
  const amount = Math.abs(difference.value);
  const noun = amount === 1 ? 'card' : 'cards';
  return difference.value > 0 ? `${amount} ${noun} too many` : `${amount} ${noun} short`;
});

const reshuffle = () => {
  previousCards.value = { ...deck.cards };
  suggestDeck();
  change.value = '';
  undoOpen.value = true;
};

const undo = () => {
  deck.cards = previousCards.value;
  undoOpen.value = false;
};

const describeChange = (before: DeckCards, after: DeckCards) => ROLES.flatMap(({ id, name }) => {
  const amount = (after[id] ?? 0) - (before[id] ?? 0);
  if (!amount) return [];
  return `${amount > 0 ? 'Add' : 'Remove'} ${Math.abs(amount)} × ${name}`;
}).join(', ');

const resize = (count: number) => {
  const before = { ...deck.cards };
  setPlayerCount(count);
  change.value = describeChange(before, deck.cards);
};

const add = (id: string) => {
  deck.cards = addCard(deck.cards, id);
  change.value = '';
};

const remove = (id: string) => {
  deck.cards = removeCard(deck.cards, id);
  change.value = '';
};

const deal = async () => {
  if (state.players.length) {
    nextGameOpen.value = true;
    return;
  }
  if (!state.deal) startDeal([]);
  await router.push({ name: 'deal' });
};
</script>

<template>
  <PageBar title="Deck builder">
    <v-btn
      :icon="mdiQrcode"
      aria-label="Show the deck to players"
      @click="qrOpen = true"
    />
  </PageBar>
  <v-main>
    <div class="page">
      <div class="stepper">
        <v-btn
          :icon="mdiMinus"
          variant="tonal"
          aria-label="One player fewer"
          :disabled="deck.playerCount <= MIN_PLAYERS"
          @click="resize(deck.playerCount - 1)"
        />
        <div class="stepper__value">
          <strong data-testid="player-count">{{ deck.playerCount }}</strong> players
        </div>
        <v-btn
          :icon="mdiPlus"
          variant="tonal"
          aria-label="One player more"
          :disabled="deck.playerCount >= MAX_PLAYERS"
          @click="resize(deck.playerCount + 1)"
        />
      </div>
      <p
        class="text-center change"
        role="status"
        data-testid="deck-change"
      >
        {{ change }}
      </p>

      <h2 class="section-title">
        Difficulty
      </h2>
      <v-btn-toggle
        v-model="deck.difficulty"
        mandatory
        divided
        variant="outlined"
        color="primary"
        class="toggle"
        @update:model-value="reshuffle"
      >
        <v-btn :value="1">
          Easy
        </v-btn>
        <v-btn :value="2">
          Medium
        </v-btn>
        <v-btn :value="3">
          Complex
        </v-btn>
      </v-btn-toggle>

      <h2 class="section-title">
        Give an advantage to
      </h2>
      <v-btn-toggle
        v-model="deck.bias"
        mandatory
        divided
        variant="outlined"
        color="primary"
        class="toggle"
        @update:model-value="reshuffle"
      >
        <v-btn value="village">
          Villagers
        </v-btn>
        <v-btn value="balanced">
          Nobody
        </v-btn>
        <v-btn value="werewolf">
          Wolves
        </v-btn>
      </v-btn-toggle>

      <div class="d-flex align-center mt-6 mb-2">
        <div>
          <h2 class="section-title ma-0">
            {{ size }} cards, {{ wolfCount(deck.cards) }} werewolves
          </h2>
          <span class="quiet">
            {{ balanceLabel(score) }} ({{ score > 0 ? '+' : '' }}{{ score }})
          </span>
        </div>
        <v-spacer />
        <v-btn
          :prepend-icon="mdiShuffleVariant"
          variant="tonal"
          @click="reshuffle"
        >
          Shuffle
        </v-btn>
      </div>
      <v-alert
        v-if="difference"
        type="warning"
        variant="tonal"
        class="mb-2"
      >
        {{ mismatch }} for {{ deck.playerCount }} players.
        <template #append>
          <v-btn
            size="small"
            @click="resize(deck.playerCount)"
          >
            Fix
          </v-btn>
        </template>
      </v-alert>

      <ul class="plain-list">
        <li
          v-for="{ role, count } in cards"
          :key="role.id"
          class="card-row"
          data-testid="deck-card"
        >
          <span
            class="card-row__emoji"
            aria-hidden="true"
          >{{ role.emoji }}</span>
          <div class="card-row__text">
            <strong :class="`text-${teamColor(role.team)}`">{{ role.name }}</strong>
            <small class="quiet">{{ role.summary }}</small>
          </div>
          <v-btn
            :icon="mdiMinus"
            variant="text"
            size="44"
            :aria-label="`Remove one ${role.name}`"
            @click="remove(role.id)"
          />
          <span class="card-row__count">{{ count }}</span>
          <v-btn
            :icon="mdiPlus"
            variant="text"
            size="44"
            :aria-label="`Add one ${role.name}`"
            :disabled="count >= getRole(role.id).maxCopies"
            @click="add(role.id)"
          />
        </li>
      </ul>
      <v-btn
        class="mt-4"
        block
        variant="tonal"
        size="large"
        :prepend-icon="mdiPlus"
        @click="pickerOpen = true"
      >
        Add a role
      </v-btn>
    </div>
  </v-main>

  <BottomBar>
    <v-btn
      block
      color="primary"
      size="large"
      :disabled="difference !== 0"
      @click="deal"
    >
      {{ state.deal && !state.players.length ? 'Continue dealing' : 'Deal these cards' }}
    </v-btn>
  </BottomBar>

  <SheetPanel
    v-model="pickerOpen"
    title="Add a role"
  >
    <RolePicker @pick="add($event); pickerOpen = false" />
  </SheetPanel>
  <DeckQrSheet
    v-model="qrOpen"
    :cards="deck.cards"
  />
  <NextGameDialog v-model="nextGameOpen" />
  <v-snackbar
    v-model="undoOpen"
    location="top"
    timeout="6000"
  >
    New deck suggested
    <template #actions>
      <v-btn @click="undo">
        Undo
      </v-btn>
    </template>
  </v-snackbar>
</template>

<style scoped>
.stepper {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
}

.stepper__value {
  min-width: 120px;
  text-align: center;
}

.stepper__value strong {
  display: block;
  font-size: 2.5rem;
  line-height: 1.1;
}

.change {
  min-height: 1.5em;
  margin-top: 8px;
}

.toggle {
  display: flex;
  width: 100%;
}

.toggle > * {
  flex: 1;
  min-width: 0;
}

.card-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.12);
}

.card-row__emoji {
  font-size: 1.5rem;
}

.card-row__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.card-row__count {
  min-width: 1.5ch;
  font-weight: 700;
  text-align: center;
}
</style>
