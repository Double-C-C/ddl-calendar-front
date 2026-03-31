/**
 * @description 米画师api
 */

import { fetchMhsDataSilent } from "./client/mhs-client";

// 基准url
const MHS_BASE_URL = "https://www.mihuashi.com/api/v1";

export function getUserSession() {
  return fetchMhsDataSilent({
    baseUrl: MHS_BASE_URL + "/session",
    method: "get",
  });
}

export function getDeadLineCalendarData(params: {
  role?: "painter" | "employer" | string;
  date?: string;
}) {
  // return fetchMhsDataSilent({
  //   request: {
  //     url:
  //   }
  // })
}
