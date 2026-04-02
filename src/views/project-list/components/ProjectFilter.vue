<script setup lang="ts">
import { NButton, NDatePicker, NSelect } from "naive-ui";
import type { ProjectFilters } from "../type";
import { ref, computed, watch } from "vue";

const props = defineProps<{
  platforms: string[];
  types: string[];
}>();

const emit = defineEmits<{
  update: [filters: ProjectFilters];
}>();

const platform = ref<string | null>(null);
const type = ref<string | null>(null);
const dateFrom = ref<number | null>(null);
const dateTo = ref<number | null>(null);

/**
 * @description 选择平台
 */
const platformOptions = computed(() => {
  return props.platforms.map((item) => ({
    label: item,
    value: item,
  }));
});

const typeOptions = computed(() => {
  return props.types.map((item) => ({
    label: item,
    value: item,
  }));
});

function formatPickerValue(value: number | null) {
  if (value === null) return "";

  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

watch([platform, type, dateFrom, dateTo], () => {
  emit("update", {
    platform: platform.value ?? "",
    type: type.value ?? "",
    dateFrom: formatPickerValue(dateFrom.value),
    dateTo: formatPickerValue(dateTo.value),
  });
});

function reset() {
  platform.value = null;
  type.value = null;
  dateFrom.value = null;
  dateTo.value = null;
}
</script>

<template>
  <div class="filter-bar">
    <NSelect
      v-model:value="platform"
      class="filter-select"
      :options="platformOptions"
      placeholder="全部来源"
      clearable
    />

    <NSelect
      v-model:value="type"
      class="filter-select"
      :options="typeOptions"
      placeholder="付款情况"
      clearable
    />

    <div class="filter-date-range">
      <NDatePicker
        v-model:value="dateFrom"
        class="filter-date"
        type="date"
        clearable
        placeholder="开始日期"
      />
      <span class="date-separator">-</span>
      <NDatePicker
        v-model:value="dateTo"
        class="filter-date"
        type="date"
        clearable
        placeholder="结束日期"
      />
    </div>

    <NButton
      quaternary
      @click="reset"
    >
      重置
    </NButton>
  </div>
</template>

<style scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #fff;
  border: 1px solid #e5e7eb;
}

.filter-select {
  width: 160px;
}

.filter-date-range {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-date {
  width: 160px;
}

.date-separator {
  color: #9ca3af;
  font-size: 14px;
}
</style>
