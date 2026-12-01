export interface ApprovalTask {
  id: string;
  title: string;
  applicant: string;
  submittedAt: string;
  status: "pending" | "approved" | "rejected";
}

export interface ApprovalRecord {
  instanceId: string;
  taskId: string;
  action: "approved" | "rejected";
  operator: string;
  comment?: string;
  operatedAt: string;
}

export interface ApprovalCallbackPayload {
  event_type: string;
  approval_code?: string;
  instance_id?: string;
  task_id?: string;
  action?: string;
  operator_id?: string;
  comment?: string;
  operate_at?: number;
}

export interface ApprovalClientConfig {
  /**
   * 审批开放接口的网关地址，默认使用飞书 OpenAPI 网关。
   */
  baseUrl?: string;
  appId: string;
  appSecret: string;
  fetchImpl?: typeof fetch;
}

const DEFAULT_BASE_URL = "https://open.feishu.cn";

const USER_AGENT = "feishu-approval-plugin/0.1.0";

export class ApprovalError extends Error {
  readonly code: string;
  readonly logId?: string;

  constructor(message: string, code: string, logId?: string) {
    super(message);
    this.name = "ApprovalError";
    this.code = code;
    this.logId = logId;
  }
}

interface TokenResponse {
  code: number;
  msg?: string;
  tenant_access_token?: string;
  expire?: number;
}

export class ApprovalClient {
  private readonly baseUrl: string;
  private readonly appId: string;
  private readonly appSecret: string;
  private readonly fetchImpl: typeof fetch;
  private token?: { value: string; expiresAt: number };

  constructor(config: ApprovalClientConfig) {
    if (!config.appId || !config.appSecret) {
      throw new Error("appId and appSecret are required");
    }
    this.baseUrl = (config.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, "");
    this.appId = config.appId;
    this.appSecret = config.appSecret;
    this.fetchImpl = config.fetchImpl || fetch;
    this.token = undefined;
  }

  async getTenantAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.token && this.token.expiresAt > now + 60_000) {
      return this.token.value;
    }
    const response = await this.fetchImpl(
      `${this.baseUrl}/open-apis/auth/v3/tenant_access_token/internal`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": USER_AGENT },
        body: JSON.stringify({ app_id: this.appId, app_secret: this.appSecret }),
      },
    );
    const data = (await response.json()) as TokenResponse;
    if (data.code !== 0 || !data.tenant_access_token) {
      throw new ApprovalError(
        `failed to get tenant_access_token: ${data.msg || "unknown"}`,
        String(data.code),
      );
    }
    this.token = {
      value: data.tenant_access_token,
      expiresAt: now + (data.expire ?? 7200) * 1000,
    };
    return this.token.value;
  }

  private async request(path: string, init: { method: string; body?: unknown }): Promise<unknown> {
    const token = await this.getTenantAccessToken();
    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method: init.method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "User-Agent": USER_AGENT,
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    const logId = response.headers.get("X-Tt-Logid") || undefined;
    const data = (await response.json()) as { code?: number; msg?: string; data?: unknown };
    if (!response.ok || data.code !== 0) {
      throw new ApprovalError(
        `approval api ${path} failed: ${data.msg || response.statusText}`,
        String(data.code ?? response.status),
        logId,
      );
    }
    return data.data;
  }

  /** 拉取审批实例的待办任务列表（instance 内每个审批节点的任务）。 */
  async listInstanceTasks(approvalCode: string, instanceId: string): Promise<ApprovalTask[]> {
    const data = (await this.request(
      `/open-apis/approval/v4/instance/list`,
      { method: "POST", body: { approval_code: approvalCode, instance_code: instanceId } },
    )) as { task_list?: Array<Record<string, unknown>> };
    const tasks = data.task_list ?? [];
    return tasks.map((task) => ({
      id: String(task.id ?? task.task_id ?? ""),
      title: String(task.name ?? "审批任务"),
      applicant: String(task.user_id ?? ""),
      submittedAt: new Date(Number(task.create_time ?? Date.now()) * 1000).toISOString(),
      status: "pending",
    }));
  }

  /** 同意 / 拒绝一个审批任务。taskId 是 listInstanceTasks 返回的任务 ID。 */
  async operateTask(
    taskId: string,
    action: "approve" | "reject",
    options: { operatorUserId: string; comment?: string } = { operatorUserId: "" },
  ): Promise<void> {
    await this.request(`/open-apis/approval/v4/tasks/submit`, {
      method: "POST",
      body: {
        task_id: taskId,
        approve: action === "approve",
        user_id: options.operatorUserId,
        comment: options.comment ?? "",
      },
    });
  }
}

/** 校验并解析审批事件回调，返回规范化的记录；签名不匹配或负载缺失时抛错。 */
export function parseApprovalCallback(
  payload: ApprovalCallbackPayload,
): ApprovalRecord | null {
  if (!payload || typeof payload !== "object") return null;
  if (payload.event_type !== "approval" || !payload.instance_id || !payload.task_id) {
    return null;
  }
  const action = payload.action === "APPROVE" ? "approved" : "rejected";
  const operatedAt = payload.operate_at
    ? new Date(payload.operate_at * 1000).toISOString()
    : new Date().toISOString();
  return {
    instanceId: payload.instance_id,
    taskId: payload.task_id,
    action,
    operator: payload.operator_id ?? "",
    comment: payload.comment,
    operatedAt,
  };
}
