<script setup lang="ts">
import { NEmpty } from "naive-ui";
import { useRoute, useRouter } from "vue-router";
import ProjectCard from "./components/ProjectCard.vue";
import ProjectFilter from "./components/ProjectFilter.vue";
import type { ProjectCardData, ProjectFilters } from "./type";
import { ref, computed, onMounted, watch } from "vue";
import { getHireRelationshipData } from "@/api/mhs-api";
import type { HireRelationship } from "@/types/mhs/type";

const route = useRoute();
const router = useRouter();
const isLoading = ref(false);
const hireRealtionshipData = ref<HireRelationship[]>([]);
// 不太推荐all, 完成单数多的话, 会导致数据很冗余
const activeType = ref<"pending" | "running" | "completed" | "interrupted" | "all">("running");
const activeOrder = ref<1 | 2 | 3>(1);
const isOnlyPaid = ref(false);

const filters = ref<ProjectFilters>({ platform: "", type: "", dateFrom: "", dateTo: "" });

/**
 * @description 企划筛选条件表单 - 一级搜索 : 支付情况 升降排序 企划状态
 * @param payType 支付类型
 */
const filterForm = ref({
  state: "",
  order: 1,
  pay_type: "",
});

const page = ref({
  current: 1,
  total: 0,
});

function mapHireRelationshipToCard(item: HireRelationship): ProjectCardData {
  return {
    id: String(item.project.id),
    title: item.project.name,
    platform: item.project.art_category || "未分类",
    type:
      item.pay_type === "full"
        ? "全款"
        : item.pay_type === "phase"
          ? "分段"
          : item.pay_type || "未支付",
    deadline: item.deadline,
    isStarred: item.is_staring,
    amount: item.total_price || item.remuneration || null,
    status:
      item.state === "pending" ||
      item.state === "running" ||
      item.state === "completed" ||
      item.state === "interrupted"
        ? item.state
        : "running",
    createdAt: item.created_at,
  };
}

function isHireRelationshipData(
  value: unknown
): value is { hire_relationships: HireRelationship[]; total_pages: number } {
  return (
    typeof value === "object" &&
    value !== null &&
    "hire_relationships" in value &&
    "total_pages" in value
  );
}

function handleFilterUpdate(nextFilters: ProjectFilters) {
  filters.value = nextFilters;
}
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

const projectCards = computed(() => hireRealtionshipData.value.map(mapHireRelationshipToCard));

const platforms = computed(() => [
  ...new Set(projectCards.value.map((project) => project.platform)),
]);
const types = computed(() => [...new Set(projectCards.value.map((project) => project.type))]);

// 数据前端本地过滤
const filteredProjects = computed(() => {
  return projectCards.value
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

// 获取企划列表,默认进行中
async function fetchData(params: {
  page?: number;
  type?: "pending" | "running" | "completed" | "interrupted";
  order?: 1 | 2 | 3;
  only_paid?: boolean;
}) {
  isLoading.value = true;

  try {
    const response = await getHireRelationshipData(params);
    if (isHireRelationshipData(response.data)) {
      hireRealtionshipData.value = response.data.hire_relationships || [];
      page.value.total = response.data.total_pages;
    } else {
      console.log("[MHS] 获取到的数据不是一个合法的数组/结构体: " + typeof response.data);
    }
  } catch (error) {
    console.log("[MHS] 获取企划列表失败, ", error);
  } finally {
    isLoading.value = false;
  }
}

// 构造请求参数
function buildRequestParams() {
  const params: {
    page?: number;
    type?: "pending" | "running" | "completed" | "interrupted";
    order?: 1 | 2 | 3;
    only_paid?: boolean;
  } = {};

  params.page = page.value.current;
  if (activeType.value !== "all") {
    params.type = activeType.value;
  }
  params.order = activeOrder.value;
  params.only_paid = isOnlyPaid.value;
  return params;
}

onMounted(() => {
  fetchData(buildRequestParams());
});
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
      @update="handleFilterUpdate"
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
  background: #fff;
  border: 1px dashed #d1d5db;
}

.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}
</style>
