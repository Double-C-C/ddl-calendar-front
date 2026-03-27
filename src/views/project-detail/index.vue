<script setup lang="ts">
import { NButton, NEmpty, NTag } from "naive-ui";
import { useProjectStore } from "@/stores/project";
import { useRoute, useRouter } from "vue-router";
import ProjectInfoCard from "./components/ProjectInfoCard.vue";
import type { ProjectDetailField } from "./type";
import { ref, computed, onMounted } from "vue";

const route = useRoute();
const router = useRouter();
const projectStore = useProjectStore();

const project = computed(() => projectStore.getById(route.params.id as string));

function deadlineClass(deadline: string) {
  const diff = Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
  if (diff <= 3) return "deadline urgent";
  if (diff <= 7) return "deadline soon";
  return "deadline normal";
}

const primaryFields = computed<ProjectDetailField[]>(() => {
  if (!project.value) return [];

  return [
    {
      label: "截止日期",
      value: project.value.deadline,
      valueClass: deadlineClass(project.value.deadline),
    },
    {
      label: "约定方式",
      value: project.value.isVerbal ? "口头约定" : "正式约定",
    },
    {
      label: "状态",
      value: project.value.status,
    },
    {
      label: "创建日期",
      value: project.value.createdAt,
    },
  ];
});

const secondaryFields = computed<ProjectDetailField[]>(() => {
  if (!project.value) return [];

  return [
    {
      label: "金额",
      value: project.value.amount ? `￥${project.value.amount}` : "未填写",
    },
    {
      label: "官方链接",
      value: project.value.officialUrl ? "打开官方页面" : "未填写",
      href: project.value.officialUrl,
    },
  ];
});

function backToList() {
  router.push("/projects");
}
</script>

<template>
  <div class="detail-view">
    <div
      v-if="project"
      class="detail-layout"
    >
      <div class="detail-header">
        <div>
          <div class="detail-label">Project Tab</div>
          <h2 class="detail-title">{{ project.title }}</h2>
          <div class="detail-tags">
            <NTag
              type="info"
              :bordered="false"
            >
              {{ project.platform }}
            </NTag>
            <NTag
              type="success"
              :bordered="false"
            >
              {{ project.type }}
            </NTag>
            <NTag
              v-if="project.isVerbal"
              type="warning"
              :bordered="false"
            >
              口头约定
            </NTag>
          </div>
        </div>

        <NButton @click="backToList">返回列表</NButton>
      </div>

      <div class="detail-cards">
        <ProjectInfoCard
          title="关键信息"
          :fields="primaryFields"
        />
        <ProjectInfoCard
          title="补充信息"
          :fields="secondaryFields"
        />
      </div>
    </div>

    <NEmpty
      v-else
      class="missing-state"
      description="未找到该企划"
    >
      <template #extra>
        <NButton @click="backToList">回到企划列表</NButton>
      </template>
    </NEmpty>
  </div>
</template>

<style scoped>
.detail-view {
  padding: 24px;
}

.detail-layout {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.detail-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.detail-label {
  color: #9ca3af;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.24em;
  text-transform: uppercase;
}

.detail-title {
  margin: 8px 0 0;
  color: #111827;
  font-size: 28px;
  font-weight: 600;
}

.detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.detail-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.missing-state {
  padding: 96px 0;
  background: #ffffff;
  border: 1px dashed #d1d5db;
}
</style>
