<template>
  <aside class="sidebar">
    <div class="sidebar-header">
      <div class="workspace-label">Workspace</div>
      <h1 class="workspace-title">DDL Calendar</h1>

      <NMenu
        class="sidebar-menu"
        :value="menuValue"
        :options="menuOptions"
        @update:value="handleMenuSelect"
      />
    </div>

    <div class="sidebar-content">
      <div class="mhs-actions">
        <NButton
          block
          :loading="mhsLoginLoading"
          @click="handleLoginMhs"
        >
          获取 MHS 登录状态
        </NButton>
        <NButton
          type="primary"
          block
          :loading="mhsLoading"
          @click="handleFetchMhsData"
        >
          从 MHS 获取数据
        </NButton>
      </div>

      <div class="upcoming-header">
        <h2 class="section-title">近期截止</h2>
        <NButton
          text
          size="small"
          @click="goToProjectList()"
        >
          查看
        </NButton>
      </div>

      <NEmpty
        v-if="upcoming.length === 0"
        class="upcoming-empty"
        description="近 7 天没有截止企划"
      />

      <div
        v-else
        class="upcoming-list"
      >
        <NCard
          v-for="project in upcoming"
          :key="project.id"
          class="upcoming-card"
          size="small"
          embedded
          @click="goToProjectList(project.deadline)"
        >
          <div class="project-title">{{ project.title }}</div>
          <div class="project-meta">
            <span class="project-platform">{{ project.platform }}</span>
            <span :class="urgencyClass(project.deadline)">{{ project.deadline }}</span>
          </div>
        </NCard>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, h, ref } from "vue";
import { NButton, NCard, NEmpty, NIcon, NMenu } from "naive-ui";
import type { MenuOption } from "naive-ui";
import { CalendarOutline, ListOutline } from "@vicons/ionicons5";
import { useRoute, useRouter } from "vue-router";

import { loginMhsManually } from "@/api/client/mhs-client";
import { getHireRelationshipData, refreshMhsUserSession } from "@/api/mhs-api";
import { useProjectStore } from "@/stores/project";
import type { HireRelationShipData } from "@/types/mhs/response-type";
import type { HireRelationship } from "@/types/mhs/type";
import { fetchAllPages } from "@/utils/page-utils";

const router = useRouter();
const route = useRoute();
const projectStore = useProjectStore();
const mhsLoginLoading = ref(false);
const mhsLoading = ref(false);

const MHS_LOGIN_URL = "https://www.mihuashi.com/login";
const MHS_CALENDAR_API =
  "https://www.mihuashi.com/api/v1/users/1260687/deadline_calendar/month?role=painter&date=2026-02";

const upcoming = computed(() => projectStore.getUpcoming(7));
const menuValue = computed(() => (route.path === "/projects" ? "projects" : "calendar"));

function renderCalendarIcon() {
  return h(NIcon, { size: 16 }, { default: () => h(CalendarOutline) });
}

function renderListIcon() {
  return h(NIcon, { size: 16 }, { default: () => h(ListOutline) });
}

const menuOptions: MenuOption[] = [
  {
    label: "日历",
    key: "calendar",
    icon: renderCalendarIcon,
  },
  {
    label: "企划列表",
    key: "projects",
    icon: renderListIcon,
  },
];

function urgencyClass(deadline: string) {
  const diff = Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
  if (diff <= 3) return "deadline urgent";
  return "deadline soon";
}

function handleMenuSelect(key: string) {
  router.push(key === "projects" ? "/projects" : "/calendar");
}

function goToProjectList(deadline?: string) {
  router.push({
    path: "/projects",
    query: deadline ? { date: deadline } : undefined,
  });
}

async function handleLoginMhs() {
  if (mhsLoginLoading.value) {
    return;
  }

  mhsLoginLoading.value = true;

  try {
    const loginResult = await loginMhsManually({
      loginUrl: MHS_LOGIN_URL,
      ttlMs: 24 * 60 * 60_000,
      loginTimeoutMs: 5 * 60_000,
      authCheckUrl: MHS_CALENDAR_API,
      authCheckResponseIncludes: "work_relationships",
    });

    console.log("[MHS] login result", loginResult);

    const userInfo = await refreshMhsUserSession();
    console.log("[MHS] user session", userInfo);
  } catch (error) {
    console.error("[MHS] login failed", error);
  } finally {
    mhsLoginLoading.value = false;
  }
}

async function handleFetchMhsData() {
  if (mhsLoading.value) {
    return;
  }

  console.log("[MHS] runtime check", {
    hasElectronAPI: typeof window !== "undefined" && "electronAPI" in window,
    userAgent: navigator.userAgent,
  });

  mhsLoading.value = true;

  try {
    const page2Response = await getHireRelationshipData({
      page: 2,
      type: "running",
      only_paid: false,
      order: 1,
    });
    console.log("[MHS] hire relationships page 2", page2Response);

    const allHireRelationships = await fetchAllPages<HireRelationship, HireRelationShipData>(
      getHireRelationshipData,
      (response) => response.hire_relationships,
      (response) => response.total_pages,
      {
        type: "running",
        order: 1,
        only_paid: false,
      }
    );

    console.log("[MHS] all hire relationships", allHireRelationships);
  } catch (error) {
    console.error("[MHS] fetch failed", error);
    window.alert("MHS 登录状态已失效，请先重新获取登录状态。");
  } finally {
    mhsLoading.value = false;
  }
}
</script>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  width: 240px;
  height: 100%;
  flex-shrink: 0;
  background: #f0f2f5;
  border-right: 1px solid #e5e7eb;
}

.sidebar-header {
  padding: 16px;
  border-bottom: 1px solid #e5e7eb;
}

.workspace-label {
  color: #6b7280;
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.workspace-title {
  margin: 8px 0 0;
  color: #111827;
  font-size: 18px;
  font-weight: 600;
}

.sidebar-menu {
  margin-top: 16px;
}

.sidebar-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px;
}

.mhs-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.upcoming-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.section-title {
  margin: 0;
  color: #6b7280;
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.upcoming-empty {
  padding: 24px 0;
  background: #f8f9fb;
  border: 1px dashed #e5e7eb;
}

.upcoming-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.upcoming-card {
  cursor: pointer;
}

.project-title {
  overflow: hidden;
  color: #111827;
  font-size: 14px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.project-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 8px;
}

.project-platform {
  overflow: hidden;
  color: #6b7280;
  font-size: 12px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.deadline {
  font-size: 12px;
}

.deadline.urgent {
  color: #dc2626;
  font-weight: 700;
}

.deadline.soon {
  color: #ea580c;
}

:deep(.n-menu-item-content) {
  border-radius: 6px;
}
</style>
