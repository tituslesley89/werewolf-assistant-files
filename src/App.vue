<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const theme = computed(() => route.meta.theme as string | undefined);
</script>

<template>
  <v-app :theme="theme">
    <router-view />
  </v-app>
</template>
