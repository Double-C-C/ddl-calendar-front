import type { MhsFetchResponse } from "../../types/mhs/playwright";
import type { DeadlineCalendarData, MhsUserSessionData } from "@/types/mhs/response-type";
import type { MhsUserInfo } from "@/types/mhs/type";

import { useUserSessionStore } from "@/stores/user-session";

import { fetchMhsDataSilent } from "./client/mhs-client";

const MHS_BASE_URL = "https://www.mihuashi.com/api/v1";

function requireMhsUserId(): number {
  const userSessionStore = useUserSessionStore();
  const session = userSessionStore.getPlatformSession("mhs");

  if (!session?.userId) {
    throw new Error("MHS userId missing. Please fetch user session first.");
  }

  return session.userId;
}

export function getUserSession(): Promise<MhsFetchResponse<MhsUserSessionData>> {
  return fetchMhsDataSilent<MhsUserSessionData>({
    baseUrl: `${MHS_BASE_URL}/session`,
    method: "GET",
    responseType: "json",
    timeoutMs: 15_000,
  });
}

// 刷新用户会话
export async function refreshMhsUserSession(): Promise<MhsUserInfo> {
  const response = await getUserSession();
  const payload = response.data;
  const userInfo =
    payload && typeof payload === "object" && "currentUser" in payload ? payload.currentUser : null;

  if (!response.ok || !userInfo || typeof userInfo !== "object") {
    throw new Error("Failed to fetch MHS user session.");
  }

  const userSessionStore = useUserSessionStore();
  userSessionStore.setPlatformSession("mhs", {
    userId: userInfo.id,
    userName: userInfo.name,
    avatarUrl: userInfo.avatar_url,
    role: userInfo.role,
    fetchedAt: new Date().toISOString(),
  });

  return userInfo;
}

export function getDeadLineCalendarData(params: {
  role?: "painter" | "employer" | string;
  date?: string;
}): Promise<MhsFetchResponse<DeadlineCalendarData>> {
  const userId = requireMhsUserId();
  const role = params.role ?? "painter";
  const date = params.date ?? new Date().toISOString().slice(0, 7);

  return fetchMhsDataSilent<DeadlineCalendarData>({
    baseUrl: `${MHS_BASE_URL}/users/${userId}/deadline_calendar/month`,
    method: "GET",
    query: {
      role,
      date,
    },
    responseType: "json",
    timeoutMs: 15_000,
  });
}
