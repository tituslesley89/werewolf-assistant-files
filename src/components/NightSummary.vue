<script setup lang="ts">
import { computed, ref } from 'vue';
import { isAlive } from '@/domain/players';
import { getRole } from '@/domain/roles';
import { useGame } from '@/store/game';
import type { NightOutcome } from '@/domain/types';
import NightPicks from './NightPicks.vue';
import PlayerPicker from './PlayerPicker.vue';

const { state, tonight, outcome } = useGame();
const suggested = outcome.value;

const living = computed(() => state.players.filter(isAlive));
const dyingIds = ref(suggested.deaths.map(({ playerId }) => playerId));
const turningIds = ref(suggested.conversions.map(({ playerId }) => playerId));

const turnable = computed(() => living.value.filter(({ id }) => (
  suggested.conversions.some(({ playerId }) => playerId === id)
)));

const playerOf = (id: string) => state.players.find((player) => player.id === id);
const nameOf = (id: string) => playerOf(id)?.name ?? 'Somebody';
const reasons = Object.fromEntries(suggested.deaths.map((death) => (
  [death.playerId, `Cause: ${death.reasons.join(', ')}`]
)));

const saves = suggested.saves.map(({ playerId, by }) => (
  by === 'toughGuy'
    ? `${nameOf(playerId)} is wounded and will die tomorrow night.`
    : `${nameOf(playerId)} was attacked but saved by the ${getRole(by).name}.`
));

const reminders = computed(() => dyingIds.value.flatMap((id) => (
  getRole(playerOf(id)?.roleId ?? '').onDeath ?? []
)));

const confirmed = (): NightOutcome => ({
  deaths: dyingIds.value.map((playerId) => ({
    playerId, reasons: suggested.deaths.find((death) => death.playerId === playerId)?.reasons ?? ['Moderator'],
  })),
  saves: suggested.saves.filter(({ playerId }) => !dyingIds.value.includes(playerId)),
  conversions: suggested.conversions.filter(({ playerId }) => (
    turningIds.value.includes(playerId) && !dyingIds.value.includes(playerId)
  )),
});

defineExpose({ confirmed });
</script>

<template>
  <article>
    <h1>Night {{ state.activeNight?.number }} summary</h1>
    <h2 class="section-title">
      What happened
    </h2>
    <NightPicks
      :picks="tonight"
      :players="state.players"
    />
    <p
      v-for="save in saves"
      :key="save"
      class="mt-2"
    >
      🛟 {{ save }}
    </p>

    <h2 class="section-title">
      Who dies tonight?
    </h2>
    <p class="mb-3 quiet">
      {{ suggested.deaths.length ? 'Suggested from tonight’s choices.' : 'No deaths suggested.' }}
      Tap a name to change it.
    </p>
    <PlayerPicker
      v-model="dyingIds"
      :players="living"
      :max="living.length"
      :captions="reasons"
    />

    <template v-if="suggested.conversions.length">
      <h2 class="section-title">
        Who becomes a werewolf?
      </h2>
      <PlayerPicker
        v-model="turningIds"
        :players="turnable"
        :max="living.length"
      />
    </template>

    <v-alert
      v-for="reminder in reminders"
      :key="reminder"
      type="info"
      variant="tonal"
      class="mt-4"
    >
      {{ reminder }}
    </v-alert>
  </article>
</template>
