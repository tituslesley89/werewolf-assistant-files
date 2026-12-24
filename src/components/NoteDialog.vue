<script setup lang="ts">
import { ref, watch } from 'vue';

const props = defineProps<{ note: string; playerName: string }>();
const open = defineModel<boolean>({ required: true });
const emit = defineEmits<{ save: [note: string] }>();
const text = ref('');

watch(open, (isOpen) => {
  if (isOpen) text.value = props.note;
}, { immediate: true });

const save = () => {
  emit('save', (text.value ?? '').trim());
  open.value = false;
};
</script>

<template>
  <v-dialog
    v-model="open"
    max-width="400"
  >
    <v-card :title="`Note for ${playerName}`">
      <v-card-text>
        <v-text-field
          v-model="text"
          label="Note"
          clearable
          autofocus
          @keydown.enter="save"
        />
      </v-card-text>
      <v-card-actions>
        <v-btn @click="open = false">
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          @click="save"
        >
          Save
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
