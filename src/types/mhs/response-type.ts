/**
 * @description 接口返回的真实数据结构
 */

import type { ProgressStatus, WorkRelationship } from "./type";

export interface DeadlineCalendarData {
  work_relationships: {
    [dateKey: string]: WorkRelationship[];
  };
  progress: {
    [key: string]: ProgressStatus;
  };
}
