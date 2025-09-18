/**
 * apiClient.ts
 * -------------------------------------------------------------
 * Cliente HTTP ligero y extensible basado en fetch con:
 *  - Multi‑entorno (usa config.apiBase de src/config/env.ts)
 *  - Tipos de error unificados (ApiError)
 *  - Retries con backoff exponencial + jitter opcional
 *  - Abort por timeout y/o AbortSignal externa
 *  - Interceptores onRequest / onResponse / onError
 *  - Helpers get / post / put / patch / delete
 *  - Serialización automática JSON cuando procede
 *
 * Uso básico:
 *   import { api } from '@/services/apiClient';
 *   const users = await api.get<User[]>('/users', { query: { page: 1 } });
 *
 * Retry ejemplo:
 *   await api.get('/flaky', { retry: { attempts: 3, baseDelayMs: 300 } });
 *
 * Abort ejemplo:
 *   const ac = new AbortController();
 *   const p = api.get('/slow', { signal: ac.signal });
 *   ac.abort();
 * -------------------------------------------------------------
 */

import { config, buildApiUrl } from '@/config/env'

/* -------------------------------------------------------------
 * Tipos
 * ----------------------------------------------------------- */

export interface RetryPolicy {
  attempts?: number // Total de intentos (incluye el primero). Default: 1 (sin retry).
  baseDelayMs?: number // Delay base para backoff exponencial. Default: 250.
  maxDelayMs?: number // Límite superior. Default: 4000.
  jitter?: boolean // Jitter aleatorio ±20%. Default: true.
  retryOn?: (resp: Response | null, error: unknown, attempt: number) => boolean | Promise<boolean>
}

export interface RequestOptions<TBody = unknown> {
  method?: string
  path?: string // Relativa o absoluta (http/https).
  query?: Record<string, unknown> // Parámetros de query.
  body?: TBody // Cuerpo (JSON si no es FormData/Blob/ArrayBuffer/string).
  headers?: Record<string, string | undefined>
  credentials?: RequestCredentials
  signal?: AbortSignal
  retry?: RetryPolicy | false
  rawResponse?: boolean // Devuelve Response sin parsear.
  expectJson?: boolean // Default true. Si false => texto (si no raw).
  transformBody?: (jsonString: string) => BodyInit
  timeoutMs?: number // Timeout específico (ms) para esta request.
}

export interface ApiClientConfig {
  baseUrl: string // Siempre normalizada con trailing slash.
  timeoutMs?: number
  onRequest?: (req: NormalizedRequest) => Promise<void> | void
  onResponse?: (resp: Response, ctx: RequestExecutionContext) => Promise<void> | void
  onError?: (error: ApiError, ctx: RequestExecutionContext) => Promise<void> | void
  errorMapper?: (resp: Response, data: unknown) => ApiError | undefined
  baseHeaders?: Record<string, string>
}

interface NormalizedRequest {
  url: string
  init: RequestInit
  original: RequestOptions
}

interface RequestExecutionContext {
  attempt: number
  maxAttempts: number
  request: NormalizedRequest
  response?: Response
}

/* -------------------------------------------------------------
 * ApiError
 * ----------------------------------------------------------- */

export class ApiError extends Error {
  override name = 'ApiError'
  status: number | null
  data: unknown
  request: { url: string; method?: string; headers?: Record<string, string> }
  response?: Response

  constructor(
    message: string,
    opts: {
      status?: number | null
      data?: unknown
      request: { url: string; method?: string; headers?: Record<string, string> }
      response?: Response
      cause?: unknown
    }
  ) {
    super(message)
    this.status = opts.status ?? null
    this.data = opts.data
    this.request = opts.request
    this.response = opts.response
    if (opts.cause) {
      // @ts-ignore
      this.cause = opts.cause
    }
  }

  isClientError() {
    return !!this.status && this.status >= 400 && this.status < 500
  }

  isServerError() {
    return !!this.status && this.status >= 500
  }

  static fromFetchFailure(url: string, init: RequestInit, cause: unknown) {
    return new ApiError('Network / Fetch error', {
      status: null,
      data: null,
      request: { url, method: init.method, headers: headersToObject(init.headers) },
      cause,
    })
  }
}

/* -------------------------------------------------------------
 * Utilidades internas
 * ----------------------------------------------------------- */

function headersToObject(h?: HeadersInit): Record<string, string> {
  if (!h) return {}
  if (h instanceof Headers) {
    const out: Record<string, string> = {}
    h.forEach((v, k) => {
      out[k] = v
    })
    return out
  }
  if (Array.isArray(h)) {
    return h.reduce<Record<string, string>>((acc, [k, v]) => {
      acc[String(k)] = String(v)
      return acc
    }, {})
  }
  return { ...(h as Record<string, string>) }
}

function buildUrl(base: string, path: string | undefined, query?: Record<string, unknown>): string {
  let url: string
  if (path && /^https?:\/\//i.test(path)) {
    url = path
  } else if (path) {
    url = base.replace(/\/+$/, '') + '/' + path.replace(/^\/+/, '')
  } else {
    url = base
  }

  if (query && Object.keys(query).length) {
    const usp = new URLSearchParams()
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null) continue
      if (Array.isArray(v)) {
        for (const item of v) usp.append(k, String(item))
      } else {
        usp.append(k, String(v))
      }
    }
    const qs = usp.toString()
    if (qs) url += (url.includes('?') ? '&' : '?') + qs
  }
  return url
}

function isJsonLike(body: unknown): boolean {
  if (body == null) return false
  if (body instanceof FormData) return false
  if (body instanceof Blob) return false
  if (body instanceof ArrayBuffer) return false
  if (typeof body === 'string') return false
  return true
}

function serializeBody(body: unknown, transform?: (b: string) => BodyInit): BodyInit | undefined {
  if (body == null) return undefined
  if (body instanceof FormData || body instanceof Blob || body instanceof ArrayBuffer || typeof body === 'string') {
    return body as BodyInit
  }
  const json = JSON.stringify(body)
  return transform ? transform(json) : json
}

function defaultRetryPredicate(resp: Response | null, error: unknown): boolean {
  if (error) return true
  if (!resp) return true
  return resp.status >= 500 && resp.status < 600 // 5xx
}

function sleep(ms: number) {
  return new Promise((res) => setTimeout(res, ms))
}

function computeBackoff(attempt: number, policy: Required<Omit<RetryPolicy, 'retryOn'>>): number {
  const base = policy.baseDelayMs * Math.pow(2, attempt - 1)
  const capped = Math.min(base, policy.maxDelayMs)
  if (!policy.jitter) return capped
  const jitter = capped * 0.2 * Math.random()
  return Math.round(capped - jitter / 2)
}

/* -------------------------------------------------------------
 * Cliente principal
 * ----------------------------------------------------------- */

export class ApiClient {
  private baseUrl: string
  private cfg: ApiClientConfig

  constructor(cfg: ApiClientConfig) {
    const normalized = cfg.baseUrl.endsWith('/') ? cfg.baseUrl : cfg.baseUrl + '/'
    this.baseUrl = normalized
    const mergedBaseHeaders = {
      Accept: 'application/json, text/plain, */*',
      ...(cfg.baseHeaders || {}),
    }
    this.cfg = {
      ...cfg,
      baseUrl: this.baseUrl,
      timeoutMs: cfg.timeoutMs ?? 0,
      baseHeaders: mergedBaseHeaders,
    }
  }

  setBaseUrl(url: string) {
    this.baseUrl = url.endsWith('/') ? url : url + '/'
    this.cfg.baseUrl = this.baseUrl
  }

  getBaseUrl() {
    return this.baseUrl
  }

  async request<T = unknown>(options: RequestOptions): Promise<T> {
    const {
      method = 'GET',
      path = '',
      query,
      body,
      headers = {},
      credentials,
      signal,
      retry,
      rawResponse = false,
      expectJson = true,
      transformBody,
      timeoutMs,
    } = options

    // Limpiar headers (eliminar undefined)
    const cleanedHeaders: Record<string, string> = {}
    for (const [k, v] of Object.entries(headers)) {
      if (v !== undefined) cleanedHeaders[k] = String(v)
    }

    const url = buildUrl(this.baseUrl, path, query)

    const init: RequestInit = {
      method,
      headers: {
        ...(this.cfg.baseHeaders || {}),
        ...cleanedHeaders,
      },
    }

    const willJson = isJsonLike(body)
    if (willJson && !(init.headers as Record<string, string>)['Content-Type']) {
      ;(init.headers as Record<string, string>)['Content-Type'] = 'application/json'
    }
    const serialized = serializeBody(body, transformBody)
    if (serialized !== undefined) init.body = serialized
    if (credentials) init.credentials = credentials

    // Timeout / Abort
    let abortController: AbortController | null = null
    let timeoutId: ReturnType<typeof setTimeout> | null = null
    const effectiveTimeout = timeoutMs ?? this.cfg.timeoutMs

    if (effectiveTimeout && effectiveTimeout > 0) {
      abortController = new AbortController()
      if (signal) {
        signal.addEventListener(
          'abort',
          () => {
            abortController?.abort(signal.reason)
          },
          { once: true }
        )
      }
      init.signal = abortController.signal
      timeoutId = setTimeout(() => abortController?.abort(`Timeout ${effectiveTimeout}ms`), effectiveTimeout)
    } else if (signal) {
      init.signal = signal
    }

    const normalized: NormalizedRequest = {
      url,
      init,
      original: options,
    }

    if (this.cfg.onRequest) {
      await this.cfg.onRequest(normalized)
    }

    // Retry policy
    const retryPolicy: RetryPolicy | false =
      retry === false
        ? false
        : {
            attempts: 1,
            baseDelayMs: 250,
            maxDelayMs: 4000,
            jitter: true,
            retryOn: defaultRetryPredicate,
            ...(retry || {}),
          }

    const maxAttempts = retryPolicy ? retryPolicy.attempts || 1 : 1
    let response: Response | undefined
    let lastError: unknown

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const ctx: RequestExecutionContext = {
        attempt,
        maxAttempts,
        request: normalized,
      }
      try {
        response = await fetch(normalized.url, normalized.init)
        ctx.response = response

        if (this.cfg.onResponse) {
          await this.cfg.onResponse(response, ctx)
        }

        if (!response.ok) {
          // Parse best-effort para enriquecer error
          let data: unknown = null
          const ct = response.headers.get('content-type') || ''
          if (ct.includes('application/json')) {
            try {
              data = await response.clone().json()
            } catch {
              /* ignore */
            }
          } else {
            try {
              data = await response.clone().text()
            } catch {
              /* ignore */
            }
          }

          const mapped = this.cfg.errorMapper?.(response, data)
          const apiErr =
            mapped ||
            new ApiError(`HTTP ${response.status}`, {
              status: response.status,
              data,
              request: {
                url: normalized.url,
                method: normalized.init.method,
                headers: headersToObject(normalized.init.headers),
              },
              response,
            })

          const shouldRetry = retryPolicy && attempt < maxAttempts && (await (retryPolicy.retryOn?.(response, apiErr, attempt) ?? false))

          if (shouldRetry && retryPolicy) {
            const delay = computeBackoff(attempt, {
              baseDelayMs: retryPolicy.baseDelayMs ?? 250,
              jitter: retryPolicy.jitter ?? true,
              maxDelayMs: retryPolicy.maxDelayMs ?? 4000,
              attempts: retryPolicy.attempts ?? 1,
            })
            await sleep(delay)
            continue
          }

          if (this.cfg.onError) {
            await this.cfg.onError(apiErr, ctx)
          }
          throw apiErr
        }

        // OK
        if (timeoutId) clearTimeout(timeoutId)
        if (rawResponse) return response as unknown as T
        if (!expectJson) {
          const text = await response.text()
          return text as unknown as T
        }
        if (response.status === 204) return null as unknown as T
        const json = await response.json()
        return json as T
      } catch (err) {
        lastError = err
        const isAbortError =
          (err instanceof DOMException && err.name === 'AbortError') || (typeof err === 'string' && err.startsWith('Timeout'))

        const apiErr = err instanceof ApiError ? err : ApiError.fromFetchFailure(normalized.url, normalized.init, err)

        if (this.cfg.onError) {
          await this.cfg.onError(apiErr, { attempt, maxAttempts, request: normalized, response })
        }

        if (isAbortError) {
          throw apiErr
        }

        const shouldRetry =
          retryPolicy && attempt < maxAttempts && (await (retryPolicy.retryOn?.(response || null, apiErr, attempt) ?? false))

        if (shouldRetry && retryPolicy) {
          const delay = computeBackoff(attempt, {
            baseDelayMs: retryPolicy.baseDelayMs ?? 250,
            jitter: retryPolicy.jitter ?? true,
            maxDelayMs: retryPolicy.maxDelayMs ?? 4000,
            attempts: retryPolicy.attempts ?? 1,
          })
          await sleep(delay)
          continue
        }

        throw apiErr
      } finally {
        if (attempt === maxAttempts && timeoutId) {
          clearTimeout(timeoutId)
        }
      }
    }

    // Exhausted
    throw lastError
  }

  /* Helpers HTTP */
  get<T = unknown>(path: string, opts: Omit<RequestOptions, 'method' | 'path'> & { path?: string } = {}) {
    return this.request<T>({ ...opts, method: 'GET', path })
  }

  delete<T = unknown>(path: string, opts: Omit<RequestOptions, 'method' | 'path'> & { path?: string } = {}) {
    return this.request<T>({ ...opts, method: 'DELETE', path })
  }

  post<T = unknown>(path: string, opts: Omit<RequestOptions, 'method' | 'path'> & { path?: string } = {}) {
    return this.request<T>({ ...opts, method: 'POST', path })
  }

  put<T = unknown>(path: string, opts: Omit<RequestOptions, 'method' | 'path'> & { path?: string } = {}) {
    return this.request<T>({ ...opts, method: 'PUT', path })
  }

  patch<T = unknown>(path: string, opts: Omit<RequestOptions, 'method' | 'path'> & { path?: string } = {}) {
    return this.request<T>({ ...opts, method: 'PATCH', path })
  }
}

/* -------------------------------------------------------------
 * Instancia por defecto
 * ----------------------------------------------------------- */

export const api = new ApiClient({
  baseUrl: config.apiBase,
  timeoutMs: 15_000,
  onRequest(/* req */) {
    if (config.isDev) {
      // Puedes habilitar logging detallado si lo necesitas:
      // console.debug('[api:req]', req.init.method, req.url);
    }
  },
  onError(error) {
    if (config.isDev) {
      // eslint-disable-next-line no-console
      console.error('[api:error]', {
        status: error.status,
        message: error.message,
        url: error.request.url,
      })
    }
  },
})

/* -------------------------------------------------------------
 * Ejemplo de servicio (Users)
 * ----------------------------------------------------------- */

export interface User {
  id: string
  email: string
  name: string
  createdAt: string
}

export const UsersService = {
  list: (page = 1) => api.get<User[]>('/users', { query: { page } }),
  get: (id: string) => api.get<User>(`/users/${id}`),
  create: (payload: { email: string; name: string }) => api.post<User>('/users', { body: payload }),
  update: (id: string, payload: Partial<Pick<User, 'email' | 'name'>>) => api.patch<User>(`/users/${id}`, { body: payload }),
  remove: (id: string) => api.delete<void>(`/users/${id}`),
}

/* -------------------------------------------------------------
 * Re-export utilidades de URL
 * ----------------------------------------------------------- */
export { buildApiUrl }
