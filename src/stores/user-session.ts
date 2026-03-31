/**
 * @description 用户会话状态存储
 */

import { defineStore } from "pinia";
export type PlatformKey = "mhs" | "huajia" | string;

// 会话简单类型定义
interface PlatformUserInfo {
  userId: number;
  userName?: string;
  avatarUrl?: string;
  role?: string;
  fetchedAt: string;
}

// Map
type PlatformSessionMap = Partial<Record<PlatformKey, PlatformUserInfo>>;

const STORAGE_KEY = "platform-user-session";

function loadFromStorage(): PlatformSessionMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PlatformSessionMap) : {};
  } catch {
    return {};
  }
}

// Store
export const useUserSessionStore = defineStore("user-session", {
  state: (): { platforms: PlatformSessionMap } => ({
    platforms: loadFromStorage(),
  }),

  getters: {
    getPlatformSession: (state) => {
      return (platform: PlatformKey) => state.platforms[platform] ?? null;
    },
  },

  actions: {
    persist() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.platforms));
    },

    setPlatformSession(platform: PlatformKey, session: PlatformUserInfo) {
      this.platforms[platform] = session;
      this.persist();
    },

    clearPlatformSession(platform: PlatformKey) {
      delete this.platforms[platform];
      this.persist();
    },

    clearAllPlatformSessions() {
      this.platforms = {};
      this.persist();
    },

    // 检测是否有对应平台的id
    requirePlatformUserId(platform: PlatformKey) {
      const session = this.platforms[platform];
      if (!session?.userId) {
        throw new Error(`${platform} userId missing`);
      }
      return session.userId;
    },
  },
});
