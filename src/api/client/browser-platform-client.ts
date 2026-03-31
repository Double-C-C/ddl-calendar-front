import type {
  BrowserFetchRequest,
  BrowserFetchResponse,
  BrowserLoginResult,
  BrowserManualLoginOptions,
  BrowserSessionStatus,
} from "../../../types/platform/browser-platform";

/**
 * @description 浏览器Client通用方法
 */
export interface BrowserPlatformGateway {
  /**
   * @description 登录
   * @param options
   * @returns
   */
  loginManually: (options: BrowserManualLoginOptions) => Promise<BrowserLoginResult>;
  /**
   * @description fetch前台活跃方法, 可以通过ms/mt等真实校验, 但是不能关闭浏览器窗口
   * @param options
   * @returns
   */
  fetchData: <T = unknown>(options: BrowserFetchRequest) => Promise<BrowserFetchResponse<T>>;
  /**
   * @description fetch后台状态方法, 可以关闭浏览器窗口, 不一定能通过严格的校验, 可以适用于大部分情况
   * @param options
   * @returns
   */
  fetchDataSilent: <T = unknown>(options: BrowserFetchRequest) => Promise<BrowserFetchResponse<T>>;
  /**
   * @description 获取会话状态方法
   * @returns
   */
  getSessionStatus: () => Promise<BrowserSessionStatus>;
  /**
   * @description 清除会话状态
   * @returns
   */
  clearSession: () => Promise<void>;
}

export class BrowserPlatformClient {
  private readonly gateway: BrowserPlatformGateway;

  constructor(gateway: BrowserPlatformGateway) {
    this.gateway = gateway;
  }

  loginManually(options: BrowserManualLoginOptions): Promise<BrowserLoginResult> {
    return this.gateway.loginManually(options);
  }

  fetchData<T = unknown>(options: BrowserFetchRequest): Promise<BrowserFetchResponse<T>> {
    return this.gateway.fetchData<T>(options);
  }

  fetchDataSilent<T = unknown>(options: BrowserFetchRequest): Promise<BrowserFetchResponse<T>> {
    return this.gateway.fetchDataSilent<T>(options);
  }

  getSessionStatus(): Promise<BrowserSessionStatus> {
    return this.gateway.getSessionStatus();
  }

  clearSession(): Promise<void> {
    return this.gateway.clearSession();
  }
}
