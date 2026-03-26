export interface Project {
  id: string;
  title: string;
  platform: string;
  type: string;
  deadline: string; // YYYY-MM-DD
  isVerbal: boolean;
  amount?: number;
  officialUrl?: string;
  status: "active" | "archived" | "favorite";
  createdAt: string;
}

export type ViewMode = "month" | "year";
