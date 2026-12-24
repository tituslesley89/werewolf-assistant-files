<script setup lang="ts">
import { mdiClose } from '@mdi/js';

defineProps<{ title: string; fullscreen?: boolean }>();
const open = defineModel<boolean>({ required: true });
</script>

<template>
  <v-bottom-sheet
    v-model="open"
    :fullscreen="fullscreen"
    :max-width="fullscreen ? undefined : 720"
    :aria-label="title"
  >
    <v-card
      class="sheet"
      :class="{ 'sheet--fullscreen': fullscreen }"
      :rounded="fullscreen ? 0 : 't-xl'"
    >
      <div class="sheet__title">
        <span>{{ title }}</span>
        <v-spacer />
        <v-btn
          :icon="mdiClose"
          variant="text"
          aria-label="Close"
          @click="open = false"
        />
      </div>
      <div class="sheet__body">
        <slot />
      </div>
      <slot name="actions" />
    </v-card>
  </v-bottom-sheet>
</template>
