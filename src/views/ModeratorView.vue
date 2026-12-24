<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  mdiCards, mdiClipboardTextClock, mdiContentSaveOutline, mdiMenu, mdiPlus, mdiQrcode,
  mdiSkipNext, mdiTimerMarkerOutline, mdiWeatherNight,
} from '@mdi/js';
import { startingCards } from '@/domain/deck';
import { gameStats } from '@/domain/players';
import type { Player } from '@/domain/types';
import { useGame } from '@/store/game';
import BottomBar from '@/components/BottomBar.vue';
import DeckQrSheet from '@/components/DeckQrSheet.vue';
import NextGameDialog from '@/components/NextGameDialog.vue';
import PlayerEditor from '@/components/PlayerEditor.vue';
import PlayerRow from '@/components/PlayerRow.vue';
import RoundMarker from '@/components/RoundMarker.vue';
import SessionsSheet from '@/components/SessionsSheet.vue';

const { state, markRound } = useGame();
const drawer = ref(false);
const editorOpen = ref(false);
const editing = ref<Player | null>(null);
const nextGameOpen = ref(false);
const sessionsOpen = ref(false);
const qrOpen = ref(false);

const stats = computed(() => gameStats(state.players));
const cardsInPlay = computed(() => startingCards(state.players, state.nights));

const openEditor = (player: Player | null) => {
  editing.value = player;
  editorOpen.value = true;
};
</script>

<template>
  <v-app-bar
    color="bar"
    flat
  >
    <template #prepend>
      <v-btn
        :icon="mdiMenu"
        aria-label="Menu"
        @click="drawer = !drawer"
      />
    </template>
    <v-app-bar-title>Werewolf Assistant</v-app-bar-title>
    <template #append>
      <RoundMarker :started-at="state.roundStartedAt" />
    </template>
  </v-app-bar>

  <v-navigation-drawer
    v-model="drawer"
    temporary
  >
    <v-list
      nav
      @click="drawer = false"
    >
      <v-list-item
        v-if="state.players.length"
        title="Next game"
        :prepend-icon="mdiSkipNext"
        @click="nextGameOpen = true"
      />
      <v-list-item
        title="Deck builder"
        :prepend-icon="mdiCards"
        :to="{ name: 'deck-builder' }"
      />
      <v-list-item
        v-if="state.players.length"
        title="Show deck to players"
        :prepend-icon="mdiQrcode"
        @click="qrOpen = true"
      />
      <v-list-item
        title="Night history"
        :prepend-icon="mdiClipboardTextClock"
        :to="{ name: 'history' }"
      />
      <v-list-item
        title="Saved groups"
        :prepend-icon="mdiContentSaveOutline"
        @click="sessionsOpen = true"
      />
    </v-list>
  </v-navigation-drawer>

  <v-main>
    <div class="page">
      <ul
        v-if="state.players.length"
        class="plain-list"
      >
        <PlayerRow
          v-for="player in state.players"
          :key="player.id"
          :player="player"
          @edit="openEditor(player)"
        />
      </ul>
      <div
        v-else
        class="empty"
      >
        <div
          class="empty__emoji"
          aria-hidden="true"
        >
          🐺
        </div>
        <h1>No players yet</h1>
        <p>Build a deck and deal it out, or add players one by one.</p>
        <v-btn
          v-if="state.deal"
          color="primary"
          size="large"
          :to="{ name: 'deal' }"
        >
          Continue dealing
        </v-btn>
        <v-btn
          :color="state.deal ? undefined : 'primary'"
          size="large"
          :to="{ name: 'deck-builder' }"
        >
          Build a deck
        </v-btn>
        <v-btn
          variant="tonal"
          size="large"
          @click="sessionsOpen = true"
        >
          Open a saved group
        </v-btn>
      </div>
    </div>
  </v-main>

  <BottomBar>
    <p
      v-if="state.players.length"
      class="text-center mb-1"
    >
      {{ stats.alive }}/{{ stats.total }} players alive · {{ stats.wolves }} werewolves alive
    </p>
    <div class="actions">
      <v-btn
        stacked
        variant="text"
        :prepend-icon="mdiPlus"
        @click="openEditor(null)"
      >
        Add
      </v-btn>
      <v-btn
        stacked
        variant="text"
        :prepend-icon="mdiTimerMarkerOutline"
        @click="markRound"
      >
        Mark time
      </v-btn>
      <v-btn
        stacked
        variant="text"
        :prepend-icon="mdiWeatherNight"
        :to="{ name: 'night' }"
        :active="false"
        :disabled="!state.players.length"
      >
        {{ state.activeNight ? 'Resume' : 'Night' }}
      </v-btn>
    </div>
  </BottomBar>

  <PlayerEditor
    v-model="editorOpen"
    :player="editing"
  />
  <NextGameDialog v-model="nextGameOpen" />
  <SessionsSheet v-model="sessionsOpen" />
  <DeckQrSheet
    v-model="qrOpen"
    :cards="cardsInPlay"
  />
</template>

<style scoped>
.actions {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding-top: 40px;
  text-align: center;
}

.empty__emoji {
  font-size: 4rem;
}
</style>
