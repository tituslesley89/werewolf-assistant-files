<script setup lang="ts">
import { mdiArrowLeft } from '@mdi/js';

defineProps<{ title: string }>();
</script>

<template>
  <v-app-bar
    color="bar"
    flat
  >
    <template #prepend>
      <v-btn
        :icon="mdiArrowLeft"
        :to="{ name: 'home' }"
        aria-label="Back to the game"
      />
    </template>
    <v-app-bar-title>{{ title }}</v-app-bar-title>
    <template #append>
      <slot />
    </template>
  </v-app-bar>
</template>
