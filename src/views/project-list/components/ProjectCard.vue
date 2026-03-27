<script setup lang="ts">
import type { Project } from "@/api/projects";
import { ref, computed } from "vue";

const props = defineProps<{ project: Project }>();
const emit = defineEmits<{ click: [project: Project] }>();

function deadlineClass(deadline: string) {
  const diff = Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
  if (diff <= 3) return "deadline urgent";
  if (diff <= 7) return "deadline soon";
  return "deadline normal";
}

const statusLabel: Record<string, string> = {
  active: "进行中",
  archived: "已归档",
  favorite: "收藏",
};

const statusClass: Record<string, string> = {
  active: "status active",
  archived: "status archived",
  favorite: "status favorite",
};
</script>

<template>
  <article
    class="project-card"
    @click="emit('click', project)"
  >
    <div class="card-header">
      <h3 class="project-title">{{ project.title }}</h3>
      <span :class="statusClass[project.status]">{{ statusLabel[project.status] }}</span>
    </div>

    <div class="tag-row">
      <span class="tag platform">{{ project.platform }}</span>
      <span class="tag type">{{ project.type }}</span>
      <span
        v-if="project.isVerbal"
        class="tag verbal"
      >
        口头约定
      </span>
    </div>

    <div class="card-footer">
      <span :class="deadlineClass(project.deadline)">截稿：{{ project.deadline }}</span>
      <span
        v-if="project.amount"
        class="amount"
      >
        ¥{{ project.amount }}
      </span>
    </div>
  </article>
</template>

<style scoped>
.project-card {
  padding: 16px;
  cursor: pointer;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease;
}

.project-card:hover {
  background: #fbfbfc;
  border-color: #cbd5e1;
}

.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.project-title {
  flex: 1;
  margin: 0;
  color: #1f2937;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
}

.status {
  flex-shrink: 0;
  padding: 2px 8px;
  font-size: 12px;
  border-radius: 999px;
}

.status.active {
  color: #1d4ed8;
  background: #dbeafe;
}

.status.archived {
  color: #6b7280;
  background: #f3f4f6;
}

.status.favorite {
  color: #a16207;
  background: #fef3c7;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.tag {
  padding: 2px 8px;
  font-size: 12px;
  border-radius: 999px;
}

.tag.platform {
  color: #6d28d9;
  background: #ede9fe;
}

.tag.type {
  color: #047857;
  background: #d1fae5;
}

.tag.verbal {
  color: #b45309;
  background: #fef3c7;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  gap: 12px;
}

.deadline,
.amount {
  font-size: 12px;
}

.deadline.urgent {
  color: #dc2626;
  font-weight: 700;
}

.deadline.soon {
  color: #f97316;
  font-weight: 500;
}

.deadline.normal,
.amount {
  color: #6b7280;
}
</style>
