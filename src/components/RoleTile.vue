<script setup lang="ts">
import { computed } from 'vue';
import { getRole, teamColor } from '@/domain/roles';

const props = defineProps<{ roleId: string; count?: number; selected?: boolean }>();
defineEmits<{ pick: [roleId: string] }>();
const role = computed(() => getRole(props.roleId));
</script>

<template>
  <button
    type="button"
    class="plain-button role-tile"
    :class="{ 'role-tile--selected': selected }"
    :aria-pressed="selected"
    @click="$emit('pick', roleId)"
  >
    <span
      class="role-tile__emoji"
      aria-hidden="true"
    >{{ role.emoji }}</span>
    <span
      class="role-tile__name"
      :class="`text-${teamColor(role.team)}`"
    >{{ role.name }}</span>
    <span
      v-if="count && count > 1"
      class="role-tile__count"
    >×{{ count }}</span>
  </button>
</template>

<style scoped>
.role-tile {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  width: 100%;
  padding: 6px 10px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.2);
  border-radius: 10px;
  text-align: left;
  touch-action: manipulation;
}

.role-tile--selected {
  border-color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.16);
}

.role-tile:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
}

.role-tile__emoji {
  font-size: 1.3rem;
}

.role-tile__name {
  flex: 1;
  min-width: 0;
  font-weight: 500;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.role-tile__count {
  font-weight: 700;
}
</style>
