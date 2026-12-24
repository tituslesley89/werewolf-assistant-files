<script setup lang="ts">
import { ref } from 'vue';
import { TEAMS } from '@/domain/roles';
import { formatDate } from '@/domain/time';
import type { ArchivedGame } from '@/domain/types';
import { deleteGame, listGames } from '@/services/storage';
import { useGame } from '@/store/game';
import GameRecord from '@/components/GameRecord.vue';
import PageBar from '@/components/PageBar.vue';

const { state } = useGame();
const games = ref(listGames());
const deletingId = ref('');

const winnerLabel = ({ winner }: ArchivedGame) => {
  const team = TEAMS.find(({ id }) => id === winner);
  return team ? `Winner: ${team.label}` : 'No winner recorded';
};

const remove = (id: string) => {
  if (deletingId.value === id) {
    deleteGame(id);
    games.value = listGames();
  }
  deletingId.value = id;
};
</script>

<template>
  <PageBar title="Night history" />
  <v-main>
    <div class="page">
      <template v-if="state.players.length">
        <h2 class="section-title">
          Current game
        </h2>
        <GameRecord
          :players="state.players"
          :nights="state.nights"
        />
      </template>
      <h2 class="section-title">
        Earlier games
      </h2>
      <p
        v-if="!games.length"
        class="quiet"
      >
        Games appear here when you start the next one.
      </p>
      <v-expansion-panels v-else>
        <v-expansion-panel
          v-for="game in games"
          :key="game.id"
        >
          <v-expansion-panel-title>
            <div>
              <strong>{{ formatDate(game.startedAt) }}</strong>
              <div class="quiet mt-1">
                {{ game.players.length }} players · {{ winnerLabel(game) }}
              </div>
            </div>
          </v-expansion-panel-title>
          <v-expansion-panel-text>
            <GameRecord
              :players="game.players"
              :nights="game.nights"
            />
            <v-btn
              class="mt-4"
              color="error"
              variant="tonal"
              @click="remove(game.id)"
            >
              {{ deletingId === game.id ? 'Tap again to delete' : 'Delete this game' }}
            </v-btn>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>
    </div>
  </v-main>
</template>
