<script setup lang="ts">
import type { Player } from '@/domain/types';

const props = withDefaults(defineProps<{
  players: Player[];
  max: number;
  captions?: Record<string, string>;
}>(), { captions: () => ({}) });
const selected = defineModel<string[]>({ required: true });

const toggle = (id: string) => {
  selected.value = selected.value.includes(id)
    ? selected.value.filter((other) => other !== id)
    : [...selected.value, id].slice(-props.max);
};
</script>

<template>
  <div class="player-picker">
    <button
      v-for="player in players"
      :key="player.id"
      type="button"
      class="plain-button player-picker__option"
      :class="{ 'player-picker__option--selected': selected.includes(player.id) }"
      :aria-pressed="selected.includes(player.id)"
      @click="toggle(player.id)"
    >
      <strong>{{ player.name }}</strong>
      <small v-if="captions[player.id]">{{ captions[player.id] }}</small>
    </button>
  </div>
</template>

<style scoped>
.player-picker {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 8px;
}

.player-picker__option {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 52px;
  padding: 6px 12px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.3);
  border-radius: 10px;
  text-align: left;
  overflow-wrap: anywhere;
  touch-action: manipulation;
}

.player-picker__option--selected {
  border-color: rgb(var(--v-theme-primary));
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
}

.player-picker__option:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
</style>
