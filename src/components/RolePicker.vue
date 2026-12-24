<script setup lang="ts">
import { computed, ref } from 'vue';
import { mdiMagnify } from '@mdi/js';
import { ROLES, TEAMS, getRole } from '@/domain/roles';
import RoleTile from './RoleTile.vue';

const props = withDefaults(defineProps<{
  selectedId?: string;
  suggestedIds?: string[];
}>(), { selectedId: '', suggestedIds: () => [] });
defineEmits<{ pick: [roleId: string] }>();

const search = ref('');

const groups = computed(() => {
  const term = (search.value ?? '').trim().toLowerCase();
  const matches = (id: string) => getRole(id).name.toLowerCase().includes(term);
  const others = ROLES.filter(({ id }) => !props.suggestedIds.includes(id));
  return [
    { label: 'In this deck', ids: props.suggestedIds },
    ...TEAMS.map(({ id, label }) => ({
      label, ids: others.filter(({ team }) => team === id).map((role) => role.id),
    })),
  ].map(({ label, ids }) => ({ label, ids: ids.filter(matches) }))
    .filter(({ ids }) => ids.length);
});
</script>

<template>
  <div>
    <v-text-field
      v-model="search"
      label="Search roles"
      :prepend-inner-icon="mdiMagnify"
      clearable
      autocomplete="off"
    />
    <section
      v-for="group in groups"
      :key="group.label"
    >
      <h3 class="section-title">
        {{ group.label }}
      </h3>
      <div class="role-picker__grid">
        <RoleTile
          v-for="id in group.ids"
          :key="id"
          :role-id="id"
          :selected="id === selectedId"
          @pick="$emit('pick', $event)"
        />
      </div>
    </section>
    <p
      v-if="!groups.length"
      class="mt-4 quiet"
    >
      No role matches “{{ search }}”.
    </p>
  </div>
</template>

<style scoped>
.role-picker__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 8px;
}
</style>
