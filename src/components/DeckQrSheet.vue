<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { renderSVG } from 'uqr';
import { encodeDeck } from '@/domain/deck';
import type { DeckCards } from '@/domain/types';
import SheetPanel from './SheetPanel.vue';

const props = defineProps<{ cards: DeckCards }>();
const open = defineModel<boolean>({ required: true });
const router = useRouter();
const message = ref('');

const link = computed(() => {
  const { href } = router.resolve({ name: 'deck', query: { cards: encodeDeck(props.cards) } });
  return new URL(href, window.location.href).href;
});
const qrImage = computed(() => {
  const svg = renderSVG(link.value, { border: 4 });
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
});

const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(link.value);
    message.value = 'Link copied';
  } catch {
    message.value = 'Copying is blocked here. Open the guide and copy its address instead.';
  }
};
</script>

<template>
  <SheetPanel
    v-model="open"
    title="Show the deck to players"
    fullscreen
  >
    <p>
      Players scan this to see every card in the deck and what it does.
      It never shows who has which card.
    </p>
    <img
      :src="qrImage"
      class="qr"
      alt="QR code that opens the deck guide"
      data-testid="qr"
    >
    <div class="d-flex justify-center flex-wrap ga-2">
      <v-btn
        color="primary"
        :href="link"
        target="_blank"
      >
        Open guide
      </v-btn>
      <v-btn
        variant="tonal"
        @click="copyLink"
      >
        Copy link
      </v-btn>
    </div>
    <p
      class="text-center mt-2"
      role="status"
    >
      {{ message }}
    </p>
  </SheetPanel>
</template>

<style scoped>
.qr {
  display: block;
  width: min(100%, 340px);
  margin: 8px auto;
  border-radius: 12px;
  background: #fff;
}
</style>
