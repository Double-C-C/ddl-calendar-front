<script setup lang="ts">
import { useProjectStore } from "@/stores/project";
import { use } from "echarts/core";
import type { EChartsOption } from "echarts";
import { CustomChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import VChart from "vue-echarts";
import type { CalendarCell } from "../type";
import { ref, computed } from "vue";

use([CanvasRenderer, CustomChart, GridComponent, TooltipComponent]);

const weekdays = ["日", "一", "二", "三", "四", "五", "六"];

const emit = defineEmits<{ dayClick: [date: string] }>();
const projectStore = useProjectStore();

const today = new Date();
const currentYear = ref(today.getFullYear());
const currentMonth = ref(today.getMonth());

const monthLabel = computed(() => {
  return new Date(currentYear.value, currentMonth.value, 1).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
  });
});

function prevMonth() {
  if (currentMonth.value === 0) {
    currentMonth.value = 11;
    currentYear.value--;
    return;
  }

  currentMonth.value--;
}

function nextMonth() {
  if (currentMonth.value === 11) {
    currentMonth.value = 0;
    currentYear.value++;
    return;
  }

  currentMonth.value++;
}

const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

function buildDate(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

const calendarCells = computed<CalendarCell[]>(() => {
  const year = currentYear.value;
  const month = currentMonth.value;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const cells: CalendarCell[] = [];

  for (let i = firstDay - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    const prevMonth = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    const date = buildDate(prevYear, prevMonth, day);
    cells.push({
      col: cells.length % 7,
      row: Math.floor(cells.length / 7),
      date,
      day,
      inMonth: false,
      isToday: date === todayStr,
      count: projectStore.deadlineCountMap[date] ?? 0,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = buildDate(year, month, day);
    cells.push({
      col: cells.length % 7,
      row: Math.floor(cells.length / 7),
      date,
      day,
      inMonth: true,
      isToday: date === todayStr,
      count: projectStore.deadlineCountMap[date] ?? 0,
    });
  }

  let nextDay = 1;
  while (cells.length < 42) {
    const nextMonth = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    const date = buildDate(nextYear, nextMonth, nextDay);
    cells.push({
      col: cells.length % 7,
      row: Math.floor(cells.length / 7),
      date,
      day: nextDay,
      inMonth: false,
      isToday: date === todayStr,
      count: projectStore.deadlineCountMap[date] ?? 0,
    });
    nextDay++;
  }

  return cells;
});

function tooltipProjects(date: string) {
  return projectStore.getByDate(date);
}

const chartOption = computed(() => {
  const series: any[] = [
    {
      type: "custom",
      data: calendarCells.value,
      silent: false,
      encode: {
        x: "col",
        y: "row",
        tooltip: "count",
      },
      renderItem(params: unknown, api: unknown) {
        const dataIndex = (params as { dataIndex?: number }).dataIndex ?? -1;
        const cell = calendarCells.value[dataIndex];
        const chartApi = api as {
          coord: (value: [number, number]) => number[];
          size: (value: [number, number]) => number[];
        };
        if (!cell) return;

        const [x, y] = chartApi.coord([cell.col, cell.row]);
        const [cellWidth, cellHeight] = chartApi.size([1, 1]);
        const boxX = x + 0.5;
        const boxY = y + 0.5;
        const boxWidth = cellWidth - 1;
        const boxHeight = cellHeight - 1;
        const dayCircleX = boxX + 18;
        const dayCircleY = boxY + 18;
        const dayTextFill = cell.isToday ? "#ffffff" : "#374151";
        const isWeekend = cell.col === 0 || cell.col === 6;
        const baseFill = cell.row % 2 === 0 ? "#ffffff" : "#fbfdff";
        const weekendFill = cell.row % 2 === 0 ? "#f8fbff" : "#f3f7ff";
        const inactiveFill = cell.row % 2 === 0 ? "#f8fafc" : "#f3f4f6";
        const cellFill = cell.inMonth ? (isWeekend ? weekendFill : baseFill) : inactiveFill;

        const children: any[] = [
          {
            type: "rect",
            shape: {
              x: boxX,
              y: boxY,
              width: boxWidth,
              height: boxHeight,
              r: 0,
            },
            style: {
              fill: cellFill,
              stroke: "#edf2f7",
              lineWidth: 0.75,
              opacity: cell.inMonth ? 1 : 0.92,
            },
            emphasis: {
              style: {
                fill: "#eff6ff",
                stroke: "#bfdbfe",
              },
            },
          },
        ];

        if (cell.isToday) {
          children.push({
            type: "circle",
            shape: {
              cx: dayCircleX,
              cy: dayCircleY,
              r: 12,
            },
            style: {
              fill: "#2563eb",
            },
          });
        }

        children.push({
          type: "text",
          style: {
            x: dayCircleX,
            y: dayCircleY,
            text: String(cell.day),
            textAlign: "center",
            textVerticalAlign: "middle",
            fill: dayTextFill,
            fontSize: 14,
            fontWeight: cell.isToday ? 700 : 400,
            opacity: cell.inMonth ? 1 : 0.9,
          },
        });

        if (cell.count) {
          const badgeX = boxX + boxWidth - 14;
          const badgeY = boxY + 12;
          children.push({
            type: "circle",
            shape: {
              cx: badgeX,
              cy: badgeY,
              r: 8,
            },
            style: {
              fill: "#ef4444",
            },
          });
          children.push({
            type: "text",
            style: {
              x: badgeX,
              y: badgeY,
              text: String(cell.count),
              textAlign: "center",
              textVerticalAlign: "middle",
              fill: "#ffffff",
              fontSize: 10,
              fontWeight: 500,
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

  const option: EChartsOption = {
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
        const cell = (params as { data?: CalendarCell }).data;
        if (!cell || !cell.count) return "";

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

  return option;
});

function handleChartClick(params: { data?: unknown }) {
  const cell = params.data as CalendarCell | undefined;
  if (!cell?.date) return;
  emit("dayClick", cell.date);
}
</script>

<template>
  <div class="calendar-panel">
    <div class="calendar-panel-header">
      <button
        class="calendar-nav-button"
        @click="prevMonth"
      >
        &#8592;
      </button>
      <span class="calendar-panel-title">{{ monthLabel }}</span>
      <button
        class="calendar-nav-button"
        @click="nextMonth"
      >
        &#8594;
      </button>
    </div>

    <div class="weekdays-row">
      <span
        v-for="weekday in weekdays"
        :key="weekday"
        class="weekday-item"
      >
        {{ weekday }}
      </span>
    </div>

    <div class="chart-wrapper">
      <VChart
        class="calendar-month-chart"
        :option="chartOption"
        autoresize
        @click="handleChartClick"
      />
    </div>
  </div>
</template>

<style scoped>
.calendar-panel {
  overflow: hidden;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  box-shadow: none;
}

.calendar-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  background: #fbfcfd;
  border-bottom: 1px solid #e5e7eb;
}

.calendar-panel-title {
  color: #1f2937;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.calendar-nav-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  color: #475569;
  cursor: pointer;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.calendar-nav-button:hover {
  color: #1d4ed8;
  background: #eff6ff;
  border-color: #bfdbfe;
}

.weekdays-row {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  padding: 0 8px;
  color: #64748b;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  background: #fafbfc;
  border-bottom: 1px solid #e5e7eb;
}

.weekday-item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  letter-spacing: 0.04em;
}

.chart-wrapper {
  padding: 0;
  background: #e5e7eb;
}

.calendar-month-chart {
  height: 24rem;
}
</style>
