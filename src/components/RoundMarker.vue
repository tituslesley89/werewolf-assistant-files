<script setup lang="ts">
import {
  computed, onBeforeUnmount, onMounted, ref,
} from 'vue';
import { timeAgo } from '@/domain/time';

const props = defineProps<{ startedAt: number | null }>();
const now = ref(Date.now());
let timer: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
  timer = setInterval(() => {
    now.value = Date.now();
  }, 1000);
});
onBeforeUnmount(() => clearInterval(timer));

const text = computed(() => (props.startedAt ? timeAgo(props.startedAt, now.value) : 'not yet'));
</script>

<template>
  <span class="round-marker">Night started<br>{{ text }}</span>
</template>

<style scoped>
.round-marker {
  padding-right: 12px;
  font-size: 0.75rem;
  line-height: 1.3;
  text-align: right;
}
</style>
