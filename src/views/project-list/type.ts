// 项目筛选器
export type ProjectFilters = {
  platform: string;
  type: string;
  dateFrom: string;
  dateTo: string;
};

export type ProjectCardData = {
  id: string;
  title: string;
  platform: string;
  type: string;
  deadline: string;
  isStarred: boolean;
  amount: number | null;
  status: "pending" | "running" | "completed" | "interrupted";
  createdAt: string;
};
