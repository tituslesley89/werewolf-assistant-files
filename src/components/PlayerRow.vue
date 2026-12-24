<script setup lang="ts">
import { computed, ref } from 'vue';
import { mdiNoteEditOutline } from '@mdi/js';
import { isAlive } from '@/domain/players';
import { getRole, teamColor } from '@/domain/roles';
import type { Player } from '@/domain/types';
import { useGame } from '@/store/game';
import NoteDialog from './NoteDialog.vue';

const props = defineProps<{ player: Player }>();
defineEmits<{ edit: [] }>();
const { toggleAlive, updatePlayer } = useGame();
const noteOpen = ref(false);
const alive = computed(() => isAlive(props.player));
const role = computed(() => getRole(props.player.roleId));
</script>

<template>
  <li
    class="player-row"
    :class="{ 'player-row--dead': !alive }"
    data-testid="player-row"
  >
    <button
      type="button"
      class="plain-button player-row__main"
      :aria-label="`Edit ${player.name}`"
      @click="$emit('edit')"
    >
      <span
        class="player-row__emoji"
        aria-hidden="true"
      >{{ role.emoji }}</span>
      <span class="player-row__text">
        <strong>{{ player.name }}</strong>
        <span :class="alive && `text-${teamColor(role.team)}`">{{ role.name }}</span>
        <em
          v-if="player.note"
          class="quiet"
        >{{ player.note }}</em>
      </span>
    </button>
    <v-btn
      :icon="mdiNoteEditOutline"
      variant="text"
      :aria-label="`Note for ${player.name}`"
      @click="noteOpen = true"
    />
    <v-btn
      :color="alive ? 'error' : undefined"
      variant="tonal"
      min-height="44"
      min-width="80"
      :aria-label="`${alive ? 'Kill' : 'Revive'} ${player.name}`"
      @click="toggleAlive(player.id)"
    >
      {{ alive ? 'Kill' : 'Revive' }}
    </v-btn>
    <NoteDialog
      v-model="noteOpen"
      :note="player.note"
      :player-name="player.name"
      @save="updatePlayer(player.id, { note: $event })"
    />
  </li>
</template>

<style scoped>
.player-row {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 0;
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.12);
}

.player-row__main {
  padding: 0;
  display: flex;
  flex: 1;
  align-items: center;
  gap: 12px;
  min-width: 0;
  min-height: 52px;
  text-align: left;
}

.player-row__emoji {
  font-size: 1.6rem;
}

.player-row__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow-wrap: anywhere;
}

.player-row--dead .player-row__main {
  opacity: 0.6;
  text-decoration: line-through;
}
</style>
