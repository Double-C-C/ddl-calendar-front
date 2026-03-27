<script setup lang="ts">
import { NEmpty } from "naive-ui";
import { useProjectStore } from "@/stores/project";
import { useRoute, useRouter } from "vue-router";
import ProjectCard from "./components/ProjectCard.vue";
import ProjectFilter from "./components/ProjectFilter.vue";
import type { ProjectFilters } from "./type";
import { ref, computed, onMounted, watch } from "vue";

const route = useRoute();
const router = useRouter();
const projectStore = useProjectStore();

const filters = ref<ProjectFilters>({ platform: "", type: "", dateFrom: "", dateTo: "" });

onMounted(() => {
  if (route.query.date) {
    filters.value.dateFrom = route.query.date as string;
    filters.value.dateTo = route.query.date as string;
  }
});

watch(
  () => route.query.date,
  (date) => {
    if (date) {
      filters.value.dateFrom = date as string;
      filters.value.dateTo = date as string;
      return;
    }

    filters.value.dateFrom = "";
    filters.value.dateTo = "";
  }
);

const platforms = computed(() => [
  ...new Set(projectStore.activeProjects.map((project) => project.platform)),
]);
const types = computed(() => [
  ...new Set(projectStore.activeProjects.map((project) => project.type)),
]);

const filteredProjects = computed(() => {
  return projectStore.activeProjects
    .filter((project) => {
      if (filters.value.platform && project.platform !== filters.value.platform) return false;
      if (filters.value.type && project.type !== filters.value.type) return false;
      if (filters.value.dateFrom && project.deadline < filters.value.dateFrom) return false;
      if (filters.value.dateTo && project.deadline > filters.value.dateTo) return false;
      return true;
    })
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
});

function openProject(id: string) {
  router.push(`/projects/${id}`);
}
</script>

<template>
  <div class="project-list-view">
    <div class="list-header">
      <div>
        <div class="list-label">List Tab</div>
        <h2 class="list-title">企划列表</h2>
      </div>
      <span class="list-count">共 {{ filteredProjects.length }} 项</span>
    </div>

    <ProjectFilter
      class="filter-panel"
      :platforms="platforms"
      :types="types"
      @update="(nextFilters) => (filters = nextFilters)"
    />

    <NEmpty
      v-if="filteredProjects.length === 0"
      class="empty-panel"
      description="没有符合条件的企划"
    />

    <div
      v-else
      class="project-grid"
    >
      <ProjectCard
        v-for="project in filteredProjects"
        :key="project.id"
        :project="project"
        @click="openProject(project.id)"
      />
    </div>
  </div>
</template>

<style scoped>
.project-list-view {
  padding: 24px;
}

.list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.list-label {
  color: #9ca3af;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.24em;
  text-transform: uppercase;
}

.list-title {
  margin: 4px 0 0;
  color: #1f2937;
  font-size: 22px;
  font-weight: 600;
}

.list-count {
  color: #9ca3af;
  font-size: 14px;
}

.filter-panel {
  margin-bottom: 16px;
}

.empty-panel {
  padding: 64px 0;
  background: #ffffff;
  border: 1px dashed #d1d5db;
}

.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}
</style>
