import type { HireRelationship, MhsUserInfo } from "./type";

/**
 * 数据库行类型
 */
export interface MhsHireDbRow {
  id?: number;
  relationship_id: number;
  platform_user_id: string;
  synced_at: string;
  raw_json: string;
}

export interface PlatformUserDbRow {
  id?: number;
  platform: string;
  platform_user_id: string;
  name: string | null;
  avatar_url: string | null;
  role: string | null;
  raw_json: string | null;
  updated_at: string;
}

/**
 * 转换函数：从 API 响应转换到数据库行
 */
export function toMhsHireDbRow(hire: HireRelationship, platformUserId: string): MhsHireDbRow {
  return {
    relationship_id: hire.id,
    platform_user_id: platformUserId,
    synced_at: new Date().toISOString(),
    raw_json: JSON.stringify(hire),
  };
}

export function toPlatformUserDbRow(platform: string, user: MhsUserInfo): PlatformUserDbRow {
  return {
    platform,
    platform_user_id: String(user.id),
    name: user.name,
    avatar_url: user.avatar_url,
    role: user.role,
    raw_json: JSON.stringify(user),
    updated_at: new Date().toISOString(),
  };
}
