import type { BrowserFetchResponse } from "types/platform/browser-platform";

export interface PaginationParams {
  page: number;
  per_page?: number;
  page_size?: number;
  [key: string]: unknown;
}

export type FetchPageFunction<TResponse> = (
  params: PaginationParams
) => Promise<BrowserFetchResponse<TResponse>>;
/**
 * @description 获取分页接口的全量数据
 * @param fetchPage
 * @param getItems
 * @param getTotalPages
 * @param initialParams
 * @param maxPage
 * @param delayMs
 * @returns Array[Datatype]
 */
export async function fetchAllPages<TItem, TResponse>(
  fetchPage: FetchPageFunction<TResponse>,
  // Item提取器 response => response.work_relationships
  getItems: (response: TResponse) => TItem[],
  getTotalPages: (response: TResponse) => number,
  initialParams: Record<string, unknown> = {},
  maxPage = 100,
  delayMs = 300
): Promise<TItem[]> {
  const allData: TItem[] = [];

  let currentPage = 1;
  let totalPages = 1;

  while (currentPage <= Math.min(totalPages, maxPage)) {
    const response = await fetchPage({
      page: currentPage,
      ...initialParams,
    });

    const payload = response.data;
    if (!response.ok || !payload || typeof payload !== "object") {
      throw new Error(`Failed to fetch page ${currentPage}.`);
    }

    totalPages = getTotalPages(payload as TResponse);
    allData.push(...getItems(payload as TResponse));

    if (currentPage < Math.min(totalPages, maxPage)) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    currentPage += 1;
  }

  return allData;
}
