<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { TEAMS } from '@/domain/roles';
import type { Winner } from '@/domain/types';
import { useGame } from '@/store/game';

const open = defineModel<boolean>({ required: true });
const router = useRouter();
const { nextGame, startDeal } = useGame();
const winner = ref<Winner | null>(null);

const start = async (keepPlayers: boolean) => {
  nextGame({ winner: winner.value, keepPlayers });
  if (!keepPlayers) startDeal([]);
  winner.value = null;
  open.value = false;
  await router.push({ name: 'deal' });
};
</script>

<template>
  <v-dialog
    v-model="open"
    max-width="440"
  >
    <v-card title="Start the next game">
      <v-card-text>
        <p>This game moves to your history. Who won?</p>
        <v-chip-group
          v-model="winner"
          column
        >
          <v-chip
            v-for="team in TEAMS"
            :key="team.id"
            :value="team.id"
            filter
            size="large"
          >
            {{ team.label }}
          </v-chip>
        </v-chip-group>
        <div class="d-flex flex-column ga-2 mt-4">
          <v-btn
            color="primary"
            size="large"
            @click="start(true)"
          >
            Deal to the same players
          </v-btn>
          <v-btn
            variant="tonal"
            size="large"
            @click="start(false)"
          >
            Deal to new players
          </v-btn>
          <v-btn
            variant="text"
            @click="open = false"
          >
            Cancel
          </v-btn>
        </div>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>
