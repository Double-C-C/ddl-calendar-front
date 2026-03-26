import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/calendar' },
  {
    path: '/calendar',
    component: () => import('@/views/calendar/index.vue'),
  },
  {
    path: '/projects',
    component: () => import('@/views/project-list/index.vue'),
  },
  {
    path: '/projects/:id',
    component: () => import('@/views/project-detail/index.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
