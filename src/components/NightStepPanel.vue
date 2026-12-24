<script setup lang="ts">
import { computed } from 'vue';
import {
  inspectTargets, lastTargets, pickLimit, usedOnNight, type NightStep,
} from '@/domain/night';
import { isAlive } from '@/domain/players';
import { getRole } from '@/domain/roles';
import type { PickDefinition } from '@/domain/types';
import { useGame } from '@/store/game';
import PlayerPicker from './PlayerPicker.vue';

const props = defineProps<{ step: NightStep }>();
const {
  state, select, selected, attackedIds,
} = useGame();

const nameOf = (id: string) => state.players.find((player) => player.id === id)?.name ?? 'Somebody';
const living = computed(() => state.players.filter(isAlive));
const isPack = computed(() => props.step.role.id === 'werewolf');
const attackedCaptions = computed(() => (
  isPack.value ? {} : Object.fromEntries(attackedIds.value.map((id) => [id, 'Attacked tonight']))
));

const holderStatus = (id: string, alive: boolean) => {
  if (!alive) return 'dead';
  return !isPack.value && attackedIds.value.includes(id) ? 'attacked tonight' : 'alive';
};

const candidates = (pick: PickDefinition) => (
  living.value.filter(({ id }) => !pick.attackedOnly || attackedIds.value.includes(id))
);

const picks = computed(() => props.step.night.picks.map((pick) => {
  const targetIds = selected(props.step.role.id, pick.id);
  const usedOn = pick.once ? usedOnNight(props.step.role.id, pick.id, state.nights) : null;
  const previous = pick.noRepeat ? lastTargets(props.step.role.id, pick.id, state.nights) : [];
  const targets = state.players.filter(({ id }) => targetIds.includes(id));
  return {
    pick,
    targetIds,
    usedOn,
    previous: previous.map(nameOf).join(', '),
    players: candidates(pick),
    max: pickLimit(props.step.role.id, pick, state.players, state.nights),
    result: pick.inspect && targets.length ? inspectTargets(pick.inspect, targets) : null,
  };
}));
</script>

<template>
  <article>
    <header class="step-header">
      <span
        class="step-header__emoji"
        aria-hidden="true"
      >{{ step.role.emoji }}</span>
      <h1>{{ step.role.name }}</h1>
    </header>
    <p class="script">
      “{{ step.night.script }}”
    </p>

    <ul class="plain-list holders">
      <li
        v-for="holder in step.holders"
        :key="holder.id"
      >
        <strong>{{ holder.name }}</strong>
        <span v-if="holder.roleId !== step.role.id"> ({{ getRole(holder.roleId).name }})</span>
        is {{ holderStatus(holder.id, isAlive(holder)) }}
      </li>
    </ul>

    <v-alert
      v-if="step.allDead"
      type="info"
      variant="tonal"
      class="mt-4"
    >
      Call this role anyway and pause for a moment, so nobody learns that they’re dead.
      Then tap Next.
    </v-alert>

    <template v-else>
      <section
        v-for="item in picks"
        :key="item.pick.id"
      >
        <h2 class="section-title">
          {{ item.pick.label }}
        </h2>
        <p
          v-if="item.usedOn"
          class="mb-2"
        >
          ⚠️ Already used on night {{ item.usedOn }}.
        </p>
        <p
          v-if="item.previous"
          class="mb-2"
        >
          ⚠️ {{ item.previous }} was chosen last night and can’t be chosen again.
        </p>
        <p
          v-if="item.max > item.pick.max"
          class="mb-2"
        >
          The Wolf Cub is dead. The werewolves may choose {{ item.max }} victims tonight.
        </p>
        <p
          v-if="!item.players.length"
          class="quiet"
        >
          Nobody was attacked tonight.
        </p>
        <PlayerPicker
          v-else
          :model-value="item.targetIds"
          :players="item.players"
          :max="item.max"
          :captions="attackedCaptions"
          @update:model-value="select(step.role.id, item.pick.id, $event)"
        />
        <p
          v-if="item.result"
          class="result"
          role="status"
          data-testid="inspect-result"
        >
          {{ item.result.positive ? '👍' : '👎' }} {{ item.result.text }}
        </p>
      </section>
    </template>
  </article>
</template>

<style scoped>
.step-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.step-header__emoji {
  font-size: 2.75rem;
}

.script {
  margin: 12px 0;
  font-size: 1.35rem;
  line-height: 1.35;
}

.holders {
  opacity: 0.85;
}

.result {
  margin-top: 12px;
  padding: 12px;
  border-radius: 10px;
  background: rgba(var(--v-theme-primary), 0.16);
  font-size: 1.25rem;
  font-weight: 600;
}
</style>
