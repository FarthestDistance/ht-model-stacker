import { createRouter, createWebHistory } from 'vue-router';
import { useSessionStore } from '@/stores/session';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/login', name: 'login', component: () => import('@/views/login/index.vue') },
    { path: '/', name: 'dashboard', component: () => import('@/views/dashboard/index.vue') },
    { path: '/product', name: 'product', component: () => import('@/views/product/index.vue') },
    {
      path: '/manufacturer',
      name: 'manufacturer',
      component: () => import('@/views/manufacturer/index.vue'),
    },
    { path: '/price', name: 'price', component: () => import('@/views/price/index.vue') },
    {
      path: '/submission',
      name: 'submission',
      component: () => import('@/views/submission/index.vue'),
    },
  ],
});

router.beforeEach(async (to) => {
  const session = useSessionStore();
  await session.restore();
  if (to.name === 'login') return session.user ? { name: 'dashboard' } : true;
  if (!session.user) return { name: 'login', query: { redirect: to.fullPath } };
  return true;
});

export default router;
