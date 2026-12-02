import Medusa from "@medusajs/js-sdk"

export const MEDUSA_BACKEND_URL =
  import.meta.env.VITE_MEDUSA_BACKEND_URL || "http://localhost:9000"
export const MEDUSA_PUBLISHABLE_KEY =
  import.meta.env.VITE_MEDUSA_PUBLISHABLE_KEY || ""

export const JWT_STORAGE_KEY = "kobo_medusa_auth_token"

export const medusa = new Medusa({
  baseUrl: MEDUSA_BACKEND_URL,
  publishableKey: MEDUSA_PUBLISHABLE_KEY,
  auth: {
    type: "jwt",
    jwtTokenStorageKey: JWT_STORAGE_KEY,
    jwtTokenStorageMethod: "local",
  },
})

export function getStoredJwtToken(): string | null {
  try {
    return window.localStorage.getItem(JWT_STORAGE_KEY)
  } catch {
    return null
  }
}

export function clearStoredJwtToken(): void {
  try {
    window.localStorage.removeItem(JWT_STORAGE_KEY)
  } catch {
    // 忽略受限存储环境异常
  }
}

export class ApiError extends Error {
  status: number
  type?: string

  constructor(message: string, status: number, type?: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.type = type
  }
}

/**
 * 统一请求 Medusa 自定义 /store/raffles/* 接口，自动附带 Publishable Key 与 Customer JWT。
 */
export async function storeApiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  if (MEDUSA_PUBLISHABLE_KEY) {
    headers.set("x-publishable-api-key", MEDUSA_PUBLISHABLE_KEY)
  }
  const token = getStoredJwtToken()
  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }

  const res = await fetch(`${MEDUSA_BACKEND_URL}${path}`, {
    ...init,
    headers,
  })

  const rawText = await res.text()
  let payload: Record<string, unknown> | null = null
  if (rawText) {
    try {
      payload = JSON.parse(rawText) as Record<string, unknown>
    } catch {
      payload = null
    }
  }

  if (!res.ok) {
    const message =
      (payload && typeof payload.message === "string" && payload.message) ||
      `Request failed with status ${res.status}`
    const type =
      payload && typeof payload.type === "string" ? payload.type : undefined
    throw new ApiError(message, res.status, type)
  }

  return payload as T
}
