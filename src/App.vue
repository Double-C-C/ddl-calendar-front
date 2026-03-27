<script setup lang="ts">
import { ref, watch } from 'vue'
import Sidebar from '@/components/layout/Sidebar.vue'
import { NTabPane, NTabs } from 'naive-ui'
import { useRoute, useRouter } from 'vue-router'

type BrowserTab = {
  key: string
  title: string
  to: string
  closable: boolean
}

const projectTitleMap: Record<string, string> = {
  '1': '原神同人合本 流光集',
  '2': '明日方舟 约稿企划',
  '3': '崩铁同人志 星穹旅途',
  '4': '蔚蓝档案 合本企划',
}

const route = useRoute()
const router = useRouter()

const tabs = ref<BrowserTab[]>([
  { key: 'calendar', title: '日历', to: '/calendar', closable: false },
  { key: 'projects', title: '企划列表', to: '/projects', closable: false },
])
const activeTabKey = ref('calendar')

function resolveTab() {
  if (route.path === '/calendar') {
    return {
      key: 'calendar',
      title: '日历',
      to: '/calendar',
      closable: false,
    }
  }

  if (route.path === '/projects') {
    return {
      key: 'projects',
      title: '企划列表',
      to: route.fullPath,
      closable: false,
    }
  }

  if (route.path.startsWith('/projects/')) {
    const projectId = route.params.id as string
    return {
      key: `project:${projectId}`,
      title: projectTitleMap[projectId] ?? '企划详情',
      to: route.fullPath,
      closable: true,
    }
  }

  return null
}

function upsertTab(tab: BrowserTab) {
  const index = tabs.value.findIndex((item) => item.key === tab.key)

  if (index === -1) {
    tabs.value.push(tab)
    return
  }

  tabs.value[index] = tab
}

watch(
  () => route.fullPath,
  () => {
    const tab = resolveTab()
    if (!tab) return
    upsertTab(tab)
    activeTabKey.value = tab.key
  },
  { immediate: true }
)

function handleTabChange(key: string) {
  const targetTab = tabs.value.find((tab) => tab.key === key)
  if (!targetTab) return
  router.push(targetTab.to)
}

function closeTab(key: string) {
  const currentTabs = [...tabs.value]
  const closingIndex = currentTabs.findIndex((tab) => tab.key === key)
  const tab = currentTabs[closingIndex]
  if (!tab || !tab.closable) return

  const fallback = currentTabs[closingIndex - 1] ?? currentTabs[closingIndex + 1] ?? currentTabs[0]
  const shouldNavigate = activeTabKey.value === key

  tabs.value = tabs.value.filter((item) => item.key !== key)

  if (shouldNavigate && fallback) {
    router.push(fallback.to)
    return
  }

  activeTabKey.value = fallback?.key ?? 'calendar'
}
</script>

<template>
  <div class="app-shell">
    <div class="app-frame">
      <Sidebar />

      <section class="content-shell">
        <header class="tabs-header">
          <NTabs
            :value="activeTabKey"
            type="card"
            size="small"
            @update:value="handleTabChange"
            @close="closeTab"
          >
            <NTabPane
              v-for="tab in tabs"
              :key="tab.key"
              :name="tab.key"
              :tab="tab.title"
              :closable="tab.closable"
            />
          </NTabs>
        </header>

        <main class="page-content">
          <RouterView />
        </main>
      </section>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  color: #111827;
  background: #f3f5f7;
}

.app-frame {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: #f8f9fb;
  border: 1px solid #e5e7eb;
}

.content-shell {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.tabs-header {
  padding: 12px 12px 0;
  background: #f6f7f9;
  border-bottom: 1px solid #e5e7eb;
}

.page-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  background: #f7f8fa;
}
</style>
