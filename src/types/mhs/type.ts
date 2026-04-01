/**
 * @description 米画师相关结构定义
 */

/**
 * @description 单个用户数据
 */
export interface MhsUserInfo {
  id: number;
  name: string;
  avatar_url: string;
  role: "employer" | "painter" | string;
  avatar_frame_url: string | null;
  ban_chat_bubble: boolean; // 是否被禁言
}
/**
 * @description 项目相关部分
 */

export interface Project {
  id: number;
  zone_id: number;
  deadline: string; // YYYY-MM-dd格式字符串, 无时分秒
  name: string; // 企划名称
  fee_rate: string;
  lower_price: number; // 企划带价区间
  upper_price: number;
  created_at: string;
  visible_type: "directional" | string; // 待补充, 为企划类型 定向企划/公开企划
  response_in: number;
  concept_phase: ProjectPhase | null; // 企划是否需要试稿
  closed: boolean; // 企划是否关闭
  credit_level: "trusty" | string; // 企划信用度
  art_category: string; // eg.价目表 , 应该是从哪邀请的
  bided_count: number; // 已应征的画师人数
  summary: string; // 列表界面简要的企划介绍 eg.您好,这是企划内容要满十个字,1,2,3...
  stype: string; // eg.其他
  example_images_count: number; // 带了多少例图
  selected_count: number; // 选中了多少例图
  is_enterprise: boolean; // 是否是商业企划
  is_verified: boolean; // 是否验证
  is_private: boolean; // 是否私人
  is_topping: boolean; // 是否置顶
}
export interface ProjectPhase {
  name: string; // eg.支付保证金
  deposit_percent: number; // 完成度 100%
}
export interface HireRelationship {
  id: number; // 数据库主键
  project_id: number; // 项目id 外键
  times: number;
  pay_type: "phase" | "full" | string; // 支付类型 全款/分段
  paid_amount: number;
  created_at: string; // 创建时间
  start_at: string;
  finished_at: string; // 项目完成时间, 没有就是进行中
  state: "pending" | "running" | "completed" | "interrupted" | string; // 项目状态 待支付保证金|进行中|完成|中断
  deadline: string;
  fee_rate: string; // 手续费倍率, 默认1.05
  refund_amount: number;
  now_progress: number;
  total_price: number; // 稿件总价
  need_comment: boolean;
  exited_at: string;
  painter_remark: string; // 画师对项目的备注
  is_staring: boolean; // 项目是否收藏
  has_disputes: boolean; // 是否有纠纷
  has_todos: boolean;
  remuneration: number;
  now_phase: ProjectPhase; // 现在的阶段
  project: Project; // 企划结构体
  employer: MhsUserInfo; // 企划方用户结构
}

export interface HireRelationshipDetailed extends HireRelationship {
  need_employer_comment: boolean;
  need_painter_comment: boolean;
  dispute_id: number | null;
  total_progress: number; // 总共阶段数量
  artist: MhsUserInfo;
  phases: ProjectPhase[];
  need_dispute_feedback: boolean; // 是否需要试稿
  todos: {
    [key: string]: string | null;
  };
}

/**
 * @description work关系结构定义
 */

export interface WorkRelationship {
  id: number; // 和hireRelationship同id
  price: number;
  state: "pending" | "running" | "completed" | "interrupted" | string; // 项目状态 待支付保证金|进行中|完成|中断
  deadline: string; // ISO8901格式
  employer: MhsUserInfo;
  painter: MhsUserInfo;
  entity: Partial<Project> & {
    id: number; // 项目ID
    name: string;
    created_at: string; // ISO8901
    entity_type: "Project" | string;
    visible_type: "directional" | string;
  };
  now_phase: ProjectPhase;
  folder: Folder;
  has_todos: boolean;
  painter_remark: string;
  is_staring: boolean;
  latest_cancellation_time: string | null;
  finished_at: string;
}

/**
 * @description 企划详情页?稿件夹?
 */
export interface Folder {
  id: number;
  work_relationship_id: number; // hire和work关系的id
  painter_id: number;
  created_at: string; // ISO8901
  updated_at: string;
  employer_id: number;
  has_new: boolean;
}

/**
 * @description ddl统计数据
 */
export interface ProgressStatus {
  numerator: number; // 当前已完成 企划/金额
  denominator: number; // 目标企划/ 金额
}
