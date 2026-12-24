<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { Player } from '@/domain/types';
import { useGame } from '@/store/game';
import RolePicker from './RolePicker.vue';
import SheetPanel from './SheetPanel.vue';

const props = defineProps<{ player: Player | null }>();
const open = defineModel<boolean>({ required: true });

const {
  state, addPlayer, updatePlayer, removePlayer,
} = useGame();

const name = ref('');
const error = ref('');
const added = ref('');
const confirmingRemoval = ref(false);

const suggestedIds = computed(() => Object.keys(state.deck.cards));

watch(open, (isOpen) => {
  if (!isOpen) return;
  name.value = props.player?.name ?? '';
  error.value = '';
  added.value = '';
  confirmingRemoval.value = false;
}, { immediate: true });

const validName = () => {
  const trimmed = (name.value ?? '').trim();
  error.value = trimmed ? '' : 'Enter a name first';
  return trimmed;
};

const saveName = () => {
  const newName = validName();
  if (!newName || !props.player) return;
  updatePlayer(props.player.id, { name: newName });
  open.value = false;
};

const pickRole = (roleId: string) => {
  const newName = validName();
  if (!newName) return;
  if (props.player) {
    updatePlayer(props.player.id, { name: newName, roleId });
    open.value = false;
    return;
  }
  addPlayer(newName, roleId);
  added.value = newName;
  name.value = '';
};

const remove = () => {
  if (!props.player) return;
  if (confirmingRemoval.value) {
    removePlayer(props.player.id);
    open.value = false;
  }
  confirmingRemoval.value = true;
};
</script>

<template>
  <SheetPanel
    v-model="open"
    :title="player ? 'Edit player' : 'Add players'"
  >
    <v-text-field
      v-model="name"
      label="Name"
      class="mt-2"
      clearable
      autocomplete="off"
      autocapitalize="words"
      :error-messages="error"
      @keydown.enter="player && saveName()"
    />
    <div
      v-if="player"
      class="d-flex ga-2 my-3"
    >
      <v-btn
        color="error"
        variant="tonal"
        @click="remove"
      >
        {{ confirmingRemoval ? 'Tap again to remove' : 'Remove' }}
      </v-btn>
      <v-spacer />
      <v-btn
        color="primary"
        @click="saveName"
      >
        Save name
      </v-btn>
    </div>
    <p
      class="my-3 quiet"
      role="status"
    >
      <template v-if="added">
        Added {{ added }}. Enter the next name, or close when you’re done.
      </template>
      <template v-else>
        {{ player ? 'Tap a role to change it.' : 'Enter a name, then tap their role.' }}
      </template>
    </p>
    <RolePicker
      :selected-id="player?.roleId"
      :suggested-ids="suggestedIds"
      @pick="pickRole"
    />
  </SheetPanel>
</template>
