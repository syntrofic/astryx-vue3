export class ApiError extends Error {
  constructor(readonly status: number, readonly detail: string) {
    super(status === 401 ? "请重新登录" : status === 429 ? "尝试过多，请稍后重试" : "操作失败，请稍后重试");
  }
}

export async function request<T>(path: string, method = "GET", data?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch("/api/v1/admin" + path, {
    method, signal, credentials: "same-origin", cache: "no-store",
    headers: data === undefined ? undefined : { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, String(body.detail ?? ""));
  return body as T;
}
