import { createRouter, createWebHashHistory } from 'vue-router';
import ModeratorView from '@/views/ModeratorView.vue';

export default createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', name: 'home', component: ModeratorView },
    { path: '/deck-builder', name: 'deck-builder', component: () => import('@/views/DeckBuilderView.vue') },
    { path: '/deal', name: 'deal', component: () => import('@/views/DealView.vue') },
    {
      path: '/night', name: 'night', component: () => import('@/views/NightView.vue'), meta: { theme: 'dark' },
    },
    { path: '/history', name: 'history', component: () => import('@/views/HistoryView.vue') },
    { path: '/deck', name: 'deck', component: () => import('@/views/DeckGuideView.vue') },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
});
