<template>
  <v-footer
    app
    color="bar"
    class="bottom-bar"
    data-testid="bottom-bar"
  >
    <div class="bottom-bar__content">
      <slot />
    </div>
  </v-footer>
</template>

<style scoped>
.bottom-bar {
  padding: 8px 12px calc(8px + env(safe-area-inset-bottom));
}

.bottom-bar__content {
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
}
</style>
