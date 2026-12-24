<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useGame } from '@/store/game';
import BottomBar from '@/components/BottomBar.vue';
import NightStepPanel from '@/components/NightStepPanel.vue';
import NightSummary from '@/components/NightSummary.vue';
import PageBar from '@/components/PageBar.vue';

const router = useRouter();
const {
  state, steps, startNight, goToStep, finishNight, cancelNight,
} = useGame();
const summary = ref<InstanceType<typeof NightSummary>>();
const cancelOpen = ref(false);

if (state.players.length) startNight();
else router.replace({ name: 'home' });

const stepIndex = computed(() => Math.min(state.activeNight?.stepIndex ?? 0, steps.value.length));
const step = computed(() => steps.value[stepIndex.value]);
const progress = computed(() => (stepIndex.value / Math.max(1, steps.value.length)) * 100);

const move = (offset: number) => {
  goToStep(stepIndex.value + offset);
  window.scrollTo({ top: 0 });
};

const save = async () => {
  if (!summary.value) return;
  const outcome = summary.value.confirmed();
  await router.push({ name: 'home' });
  finishNight(outcome);
};

const cancel = async () => {
  cancelOpen.value = false;
  await router.push({ name: 'home' });
  cancelNight();
};
</script>

<template>
  <PageBar :title="`Night ${state.activeNight?.number ?? ''}`">
    <v-btn
      variant="text"
      @click="cancelOpen = true"
    >
      Cancel night
    </v-btn>
  </PageBar>
  <v-main>
    <v-progress-linear
      :model-value="progress"
      color="primary"
      aria-label="Night progress"
    />
    <div
      v-if="state.activeNight"
      class="page"
    >
      <NightStepPanel
        v-if="step"
        :key="step.role.id"
        :step="step"
      />
      <NightSummary
        v-else
        ref="summary"
      />
    </div>
  </v-main>
  <BottomBar>
    <div class="d-flex align-center ga-2">
      <v-btn
        variant="tonal"
        size="large"
        :disabled="stepIndex === 0"
        @click="move(-1)"
      >
        Back
      </v-btn>
      <span class="flex-grow-1 text-center">
        {{ step ? `${stepIndex + 1} of ${steps.length}` : 'Summary' }}
      </span>
      <v-btn
        v-if="step"
        color="primary"
        size="large"
        @click="move(1)"
      >
        Next
      </v-btn>
      <v-btn
        v-else
        color="primary"
        size="large"
        @click="save"
      >
        Start the day
      </v-btn>
    </div>
  </BottomBar>
  <v-dialog
    v-model="cancelOpen"
    max-width="400"
  >
    <v-card
      title="Cancel this night?"
      text="Everything recorded tonight will be lost."
    >
      <v-card-actions>
        <v-btn @click="cancelOpen = false">
          Keep going
        </v-btn>
        <v-btn
          color="error"
          @click="cancel"
        >
          Cancel night
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
