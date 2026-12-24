<script setup lang="ts">
import { isAlive } from '@/domain/players';
import { getRole } from '@/domain/roles';
import type { NightRecord, Player } from '@/domain/types';
import NightPicks from './NightPicks.vue';

const props = defineProps<{ players: Player[]; nights: NightRecord[] }>();
const nameOf = (id: string) => props.players.find((player) => player.id === id)?.name ?? 'A removed player';
</script>

<template>
  <section
    v-for="night in nights"
    :key="night.number"
    class="mb-4"
  >
    <h3 class="section-title">
      Night {{ night.number }}
    </h3>
    <NightPicks
      :picks="night.picks"
      :players="players"
    />
    <p
      v-for="death in night.deaths"
      :key="death.playerId"
    >
      💀 <strong>{{ nameOf(death.playerId) }}</strong> died ({{ death.reasons.join(', ') }})
    </p>
    <p
      v-for="save in night.saves"
      :key="save.playerId"
    >
      🛟 <strong>{{ nameOf(save.playerId) }}</strong> survived an attack
      ({{ getRole(save.by).name }})
    </p>
    <p
      v-for="change in night.conversions"
      :key="change.playerId"
    >
      🐺 <strong>{{ nameOf(change.playerId) }}</strong> became a werewolf
    </p>
  </section>
  <p
    v-if="!nights.length"
    class="quiet"
  >
    No nights recorded.
  </p>
  <h3 class="section-title">
    Players
  </h3>
  <ul class="plain-list">
    <li
      v-for="player in players"
      :key="player.id"
    >
      {{ getRole(player.roleId).emoji }} {{ player.name }},
      {{ getRole(player.roleId).name }}{{ isAlive(player) ? '' : ' 💀' }}
    </li>
  </ul>
</template>
