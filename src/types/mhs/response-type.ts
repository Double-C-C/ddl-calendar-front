/**
 * @description 接口返回的真实数据结构
 */

import type { MhsUserInfo, ProgressStatus, WorkRelationship } from "./type";

// DDl 日历接口
export interface DeadlineCalendarData {
  work_relationships: {
    [dateKey: string]: WorkRelationship[];
  };
  progress: {
    [key: string]: ProgressStatus;
  };
}

export interface MhsUserSessionData {
  currentUser: MhsUserInfo;
}
