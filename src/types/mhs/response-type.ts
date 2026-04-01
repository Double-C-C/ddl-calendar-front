/**
 * @description 接口返回的真实数据结构
 */

import type { HireRelationship, MhsUserInfo, ProgressStatus, WorkRelationship } from "./type";

// DDl 日历接口
export interface DeadlineCalendarData {
  work_relationships: {
    [dateKey: string]: WorkRelationship[];
  };
  progress: {
    [key: string]: ProgressStatus;
  };
}

// HireR返回体
export interface HireRelationShipData {
  total_pages: number;
  hire_relationships: HireRelationship[];
}
// session 返回体
export interface MhsUserSessionData {
  current_user: MhsUserInfo;
}
