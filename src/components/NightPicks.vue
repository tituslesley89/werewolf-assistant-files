<script setup lang="ts">
import { computed } from 'vue';
import { getRole } from '@/domain/roles';
import type { NightPick, Player } from '@/domain/types';

const props = defineProps<{ picks: NightPick[]; players: Player[] }>();

const names = (ids: string[]) => ids
  .map((id) => props.players.find((player) => player.id === id)?.name ?? 'a removed player')
  .join(' and ');

const VERBS: Record<NightPick['effect'], string> = {
  kill: 'attacked',
  heal: 'healed',
  protect: 'protected',
  bless: 'blessed',
  convert: 'turned',
  link: 'linked',
  inspect: 'checked',
  mark: 'chose',
};

const lines = computed(() => props.picks.map((pick) => ({
  key: `${pick.stepId}/${pick.pickId}`,
  role: getRole(pick.stepId),
  actors: names(pick.actorIds),
  text: `${VERBS[pick.effect]} ${names(pick.targetIds)}`,
})));
</script>

<template>
  <p
    v-if="!lines.length"
    class="quiet"
  >
    Nobody used a power.
  </p>
  <ul
    v-else
    class="plain-list"
  >
    <li
      v-for="line in lines"
      :key="line.key"
      class="py-1"
    >
      {{ line.role.emoji }} <strong>{{ line.role.name }}</strong>
      <span class="quiet"> ({{ line.actors }})</span> {{ line.text }}
    </li>
  </ul>
</template>
