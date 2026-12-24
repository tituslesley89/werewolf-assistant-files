<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { mdiDeleteOutline } from '@mdi/js';
import type { SavedSession } from '@/domain/types';
import {
  MAX_SESSIONS, addSession, deleteSession, listSessions,
} from '@/services/storage';
import { useGame } from '@/store/game';
import SheetPanel from './SheetPanel.vue';

const open = defineModel<boolean>({ required: true });
const { state, openPlayers } = useGame();
const sessions = ref<SavedSession[]>([]);
const name = ref('');
const error = ref('');
const deletingId = ref('');

const refresh = () => {
  sessions.value = listSessions();
  deletingId.value = '';
};

watch(open, (isOpen) => {
  if (!isOpen) return;
  name.value = '';
  error.value = '';
  refresh();
}, { immediate: true });

const isFull = computed(() => sessions.value.length >= MAX_SESSIONS);

const save = () => {
  const newName = (name.value ?? '').trim();
  if (!newName) error.value = 'Enter a name first';
  else if (sessions.value.some((session) => session.name === newName)) error.value = 'That name is already used';
  else if (!addSession(newName, state.players)) error.value = 'This phone has no storage space left';
  else {
    error.value = '';
    name.value = '';
    refresh();
  }
};

const load = (session: SavedSession) => {
  openPlayers(session.players);
  open.value = false;
};

const remove = (id: string) => {
  if (deletingId.value === id) {
    deleteSession(id);
    refresh();
  } else deletingId.value = id;
};
</script>

<template>
  <SheetPanel
    v-model="open"
    title="Saved groups"
  >
    <template v-if="state.players.length">
      <p v-if="isFull">
        You can keep {{ MAX_SESSIONS }} groups. Delete one to save another.
      </p>
      <div
        v-else
        class="d-flex ga-2 align-start mt-2"
      >
        <v-text-field
          v-model="name"
          label="Save current players as"
          :error-messages="error"
          @keydown.enter="save"
        />
        <v-btn
          color="primary"
          min-height="48"
          @click="save"
        >
          Save
        </v-btn>
      </div>
    </template>
    <h3 class="section-title">
      Open a group
    </h3>
    <p
      v-if="!sessions.length"
      class="quiet"
    >
      No saved groups yet.
    </p>
    <p
      v-else
      class="quiet"
    >
      Opening a group replaces the players in the current game.
    </p>
    <v-list>
      <v-list-item
        v-for="session in sessions"
        :key="session.id"
        :title="session.name"
        :subtitle="`${session.players.length} players`"
        @click="load(session)"
      >
        <template #append>
          <v-btn
            :prepend-icon="mdiDeleteOutline"
            variant="text"
            :color="deletingId === session.id ? 'error' : undefined"
            :aria-label="`Delete ${session.name}`"
            @click.stop="remove(session.id)"
          >
            {{ deletingId === session.id ? 'Tap again' : 'Delete' }}
          </v-btn>
        </template>
      </v-list-item>
    </v-list>
  </SheetPanel>
</template>
