/**
 * @description 米画师相关结构定义
 */

/**
 * @description 单个用户数据
 */
export interface MhsUserInfo {
  id: number;
  mhs_user_id: number;
  name: string;
  avatar_url: string;
  role: "employer" | "painter" | string;
  avatar_frame_url: string | null;
  ban_chat_bubble: boolean;
}
