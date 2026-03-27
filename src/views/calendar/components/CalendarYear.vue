<script setup lang="ts">
import { useProjectStore } from "@/stores/project";
import { use } from "echarts/core";
import type { EChartsOption } from "echarts";
import { CustomChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import VChart from "vue-echarts";
import type { YearCell } from "../type";
import { ref, computed } from "vue";

use([CanvasRenderer, CustomChart, GridComponent, TooltipComponent]);

type MonthChart = {
  label: string;
  cells: YearCell[];
  option: EChartsOption;
};

const emit = defineEmits<{ dayClick: [date: string] }>();
const projectStore = useProjectStore();

const currentYear = ref(new Date().getFullYear());
const today = new Date();
const todayStr = today.toISOString().slice(0, 10);

function buildDate(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function tooltipProjects(date: string) {
  return projectStore.getByDate(date);
}

function createMonthOption(cells: YearCell[]): EChartsOption {
  const series: any[] = [
    {
      type: "custom",
      data: cells,
      silent: false,
      encode: {
        x: "col",
        y: "row",
        tooltip: "count",
      },
      renderItem(params: unknown, api: unknown) {
        const dataIndex = (params as { dataIndex?: number }).dataIndex ?? -1;
        const cell = cells[dataIndex];
        const chartApi = api as {
          coord: (value: [number, number]) => number[];
          size: (value: [number, number]) => number[];
        };
        if (!cell) return;

        const [x, y] = chartApi.coord([cell.col, cell.row]);
        const [cellWidth, cellHeight] = chartApi.size([1, 1]);
        const centerX = x + cellWidth / 2;
        const centerY = y + cellHeight / 2;

        const children: any[] = [];

        if (cell.isToday) {
          children.push({
            type: "circle",
            shape: {
              cx: centerX,
              cy: centerY,
              r: Math.min(cellWidth, cellHeight) / 2 - 1,
            },
            style: {
              fill: "#2563eb",
            },
          });
        }

        children.push({
          type: "text",
          style: {
            x: centerX,
            y: centerY,
            text: String(cell.day),
            textAlign: "center",
            textVerticalAlign: "middle",
            fill: cell.isToday ? "#ffffff" : cell.count ? "#ef4444" : "#4b5563",
            fontSize: 12,
            fontWeight: cell.count ? 700 : 400,
          },
        });

        if (cell.count) {
          children.push({
            type: "circle",
            shape: {
              cx: centerX + cellWidth / 2 - 5,
              cy: centerY - cellHeight / 2 + 5,
              r: 3,
            },
            style: {
              fill: "#ef4444",
            },
          });
        }

        return {
          type: "group",
          x: 0,
          y: 0,
          children,
        };
      },
    },
  ];

  return {
    animation: false,
    grid: {
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      containLabel: false,
    },
    xAxis: {
      type: "value",
      min: 0,
      max: 7,
      interval: 1,
      show: false,
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 6,
      interval: 1,
      inverse: true,
      show: false,
    },
    tooltip: {
      trigger: "item",
      backgroundColor: "#1f2937",
      borderWidth: 0,
      padding: 0,
      textStyle: {
        color: "#ffffff",
        fontSize: 12,
      },
      extraCssText: "border-radius: 12px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.2);",
      formatter: (params: unknown) => {
        const cell = (params as { data?: YearCell }).data;
        if (!cell?.count) return "";

        const projects = tooltipProjects(cell.date);
        const items = projects
          .map(
            (project) =>
              `<div style="padding: 2px 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">· ${project.title}</div>`
          )
          .join("");

        return [
          '<div style="width: 192px; padding: 8px;">',
          `<div style="font-weight: 600; margin-bottom: 4px;">${cell.date} 截稿</div>`,
          items,
          "</div>",
        ].join("");
      },
    },
    series,
  };
}

const months = computed<MonthChart[]>(() => {
  const result: MonthChart[] = [];

  for (let month = 0; month < 12; month++) {
    const label = new Date(currentYear.value, month, 1).toLocaleDateString("zh-CN", {
      month: "short",
    });
    const daysInMonth = new Date(currentYear.value, month + 1, 0).getDate();
    const cells: YearCell[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const date = buildDate(currentYear.value, month, day);
      cells.push({
        col: (day - 1) % 7,
        row: Math.floor((day - 1) / 7),
        date,
        day,
        isToday: date === todayStr,
        count: projectStore.deadlineCountMap[date] ?? 0,
      });
    }

    result.push({
      label,
      cells,
      option: createMonthOption(cells),
    });
  }

  return result;
});

function handleChartClick(params: { data?: unknown }) {
  const cell = params.data as YearCell | undefined;
  if (!cell?.date) return;
  emit("dayClick", cell.date);
}
</script>

<template>
  <div class="year-view">
    <div class="year-toolbar">
      <button
        class="year-nav-button"
        @click="currentYear--"
      >
        &#8592; {{ currentYear - 1 }}
      </button>
      <span class="year-title">{{ currentYear }} 年</span>
      <button
        class="year-nav-button"
        @click="currentYear++"
      >
        {{ currentYear + 1 }} &#8594;
      </button>
    </div>

    <div class="month-grid">
      <div
        v-for="month in months"
        :key="month.label"
        class="month-card"
      >
        <div class="month-label">{{ month.label }}</div>
        <VChart
          class="calendar-year-chart"
          :option="month.option"
          autoresize
          @click="handleChartClick"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.year-view {
  display: flex;
  flex-direction: column;
}

.year-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.year-nav-button {
  padding: 4px 12px;
  color: #6b7280;
  cursor: pointer;
  background: transparent;
  border: 0;
}

.year-nav-button:hover {
  background: #f3f4f6;
}

.year-title {
  color: #1f2937;
  font-weight: 600;
}

.month-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.month-card {
  padding: 12px;
  background: #ffffff;
  border: 1px solid #e5e7eb;
}

.month-label {
  margin-bottom: 8px;
  color: #4b5563;
  font-size: 14px;
  font-weight: 600;
  text-align: center;
}

.calendar-year-chart {
  height: 9rem;
}
</style>
