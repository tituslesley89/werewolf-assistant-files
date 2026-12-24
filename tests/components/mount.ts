import { mount } from '@vue/test-utils';
import { vi } from 'vitest';
import { nextTick } from 'vue';
import type { Player } from '@/domain/types';

interface SavedGame { players?: Player[]; [key: string]: unknown }

export const mountApp = async (path: string, game: SavedGame) => {
  vi.resetModules();
  localStorage.setItem('currentGame', JSON.stringify(game));
  const { default: router } = await import('@/router');
  const { default: vuetify } = await import('@/plugins/vuetify');
  const { default: App } = await import('@/App.vue');
  await router.push(path);
  await router.isReady();
  const wrapper = mount(App, { global: { plugins: [router, vuetify] }, attachTo: document.body });
  await nextTick();
  const click = async (name: string) => {
    const button = [...document.querySelectorAll<HTMLElement>('button, a')]
      .find((element) => (element.getAttribute('aria-label') ?? element.textContent ?? '').trim().startsWith(name));
    if (!button) throw new Error(`No button called ${name}`);
    button.click();
    await nextTick();
  };
  return { wrapper, click, router };
};
