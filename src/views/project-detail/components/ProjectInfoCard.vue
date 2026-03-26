<script setup lang="ts">
import { NCard } from 'naive-ui'
import type { ProjectDetailField } from '../type'

defineProps<{
  title: string
  fields: ProjectDetailField[]
}>()
</script>

<template>
  <NCard :title="title" size="small">
    <div class="info-list">
      <div
        v-for="field in fields"
        :key="field.label"
        class="info-row"
        :class="{ 'info-row-start': !!field.href }"
      >
        <span class="info-label">{{ field.label }}</span>
        <a
          v-if="field.href"
          :href="field.href"
          target="_blank"
          rel="noopener noreferrer"
          class="official-link"
        >
          {{ field.value }}
        </a>
        <span v-else :class="field.valueClass ?? 'info-value'">{{ field.value }}</span>
      </div>
    </div>
  </NCard>
</template>

<style scoped>
.info-list {
  display: flex;
  flex-direction: column;
}

.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px solid #f3f4f6;
}

.info-row:last-child {
  border-bottom: 0;
}

.info-row-start {
  align-items: flex-start;
}

.info-label {
  color: #9ca3af;
  font-size: 14px;
}

.info-value,
.official-link {
  color: #374151;
  font-size: 14px;
}

.official-link {
  text-decoration: none;
}

.official-link:hover {
  text-decoration: underline;
}

.deadline {
  font-size: 14px;
}

.deadline.urgent {
  color: #dc2626;
  font-weight: 700;
}

.deadline.soon {
  color: #f97316;
}

.deadline.normal {
  color: #4b5563;
}
</style>
