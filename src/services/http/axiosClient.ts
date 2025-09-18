/**
 * axiosClient.ts
 * -----------------------------------------------------------------------------
 * Cliente Axios centralizado con:
 *  - BaseURL dinámica desde configuración de entorno.
 *  - Interceptores de request/response.
 *  - Inyección automática de access token (Bearer).
 *  - Renovación (refresh) automática de tokens al recibir 401.
 *  - Cola de peticiones concurrentes mientras se renueva el token (evita tormenta).
 *  - API utilitaria para login, logout y actualización de tokens.
 *  - Persistencia opcional en localStorage (configurable).
 *
 * Suposiciones de endpoints (ajusta a tu backend real):
 *  - POST /auth/login        -> { accessToken, refreshToken, user }
 *  - POST /auth/refresh      -> { accessToken, refreshToken? } (refreshToken opcionalmente rotado)
 *  - POST /auth/logout       -> 204 o 200 (opcional)
 *
 * Eventos/Callbacks:
 *  - onTokensUpdated(tokens)    → se dispara cada vez que cambian los tokens.
 *  - onAuthLost(reason)         → se dispara cuando falla el refresh y se hace logout automático.
 *
 * Uso rápido:
 *   import { api, login, logout } from '@/services/http/axiosClient';
 *
 *   await login({ email, password });
 *   const { data } = await api.get<User[]>('/users');
 *
 * Integración con Pinia:
 *  - El user store puede:
 *      - escuchar onTokensUpdated para guardar tokens y perfil
 *      - llamar setTokens / clearTokens
 *
 * Ajusta la interfaz LoginResponse / RefreshResponse a tu backend real.
 * -----------------------------------------------------------------------------
 */

import axios from 'axios'
import type { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios'

import { config } from '@/config/env'

/* -------------------------------------------------------------------------- */
/* Tipos                                                                      */
/* -------------------------------------------------------------------------- */

export interface ApiTokens {
  accessToken: string
  refreshToken: string
  /** (Opcional) época (ms) de expiración del access token si el backend lo entrega */
  accessTokenExpiresAt?: number
  [k: string]: unknown
}

export interface LoginCredentials {
  email: string
  password: string
  [k: string]: unknown
}

export interface LoginResponse {
  accessToken: string
  refreshToken: string
  user?: any // Reemplaza con un tipo User definido en tu dominio
  accessTokenExpiresAt?: number
  [k: string]: unknown
}

export interface RefreshResponse {
  accessToken: string
  refreshToken?: string
  accessTokenExpiresAt?: number
  [k: string]: unknown
}

export interface AxiosAuthClientOptions {
  /**
   * Decide si se persisten tokens en localStorage.
   * @default true
   */
  persist?: boolean
  /**
   * Prefijos de storage (clave base)
   * @default 'auth'
   */
  storageKey?: string
  /**
   * Hook invocado al actualizar tokens (login, refresh, setTokens manual).
   */
  onTokensUpdated?: (tokens: ApiTokens | null) => void
  /**
   * Hook invocado cuando la sesión expira o el refresh falla.
   */
  onAuthLost?: (reason: 'refresh_failed' | 'invalid_tokens' | 'logout') => void
  /**
   * Función para obtener tokens iniciales (por ejemplo, inyectados desde SSR).
   */
  getInitialTokens?: () => ApiTokens | null
  /**
   * Endpoint de login relativo.
   * @default '/auth/login'
   */
  loginPath?: string
  /**
   * Endpoint de refresh relativo.
   * @default '/auth/refresh'
   */
  refreshPath?: string
  /**
   * Endpoint de logout relativo (opcional).
   * @default '/auth/logout'
   */
  logoutPath?: string
  /**
   * Umbral en ms para intentar renovar (refresh) antes de que el token expire.
   * (Requiere que `accessTokenExpiresAt` exista)
   * @default 15_000 (15s)
   */
  proactiveRefreshWindowMs?: number
  /**
   * Evita que se intente refresh más de una vez por respuesta 401 ofuscando loops.
   * @default true
   */
  guardRefreshLoop?: boolean
}

/* -------------------------------------------------------------------------- */
/* Estado interno & utilidades                                                */
/* -------------------------------------------------------------------------- */

const defaultOptions: Required<Omit<AxiosAuthClientOptions, 'onTokensUpdated' | 'onAuthLost' | 'getInitialTokens'>> = {
  persist: true,
  storageKey: 'auth',
  loginPath: '/auth/login',
  refreshPath: '/auth/refresh',
  logoutPath: '/auth/logout',
  proactiveRefreshWindowMs: 15_000,
  guardRefreshLoop: true,
}

let options: AxiosAuthClientOptions = { ...defaultOptions }
let currentTokens: ApiTokens | null = null
let isRefreshing = false
let refreshPromise: Promise<ApiTokens | null> | null = null
const refreshQueue: {
  resolve: (value: ApiTokens | null) => void
  reject: (err: unknown) => void
}[] = []

/**
 * Marca de cabecera interna para prevenir loops de refresh infinitos.
 */
const REFRESH_GUARD_HEADER = 'x-refresh-attempt'

/* -- Storage helpers ------------------------------------------------------- */

function storageKeys() {
  const base = options.storageKey || 'auth'
  return {
    access: `${base}:access`,
    refresh: `${base}:refresh`,
    meta: `${base}:meta`,
  }
}

function persistTokens(tokens: ApiTokens | null) {
  if (!options.persist) return
  const sk = storageKeys()
  if (!tokens) {
    localStorage.removeItem(sk.access)
    localStorage.removeItem(sk.refresh)
    localStorage.removeItem(sk.meta)
    return
  }
  localStorage.setItem(sk.access, tokens.accessToken)
  localStorage.setItem(sk.refresh, tokens.refreshToken)
  const meta: Record<string, unknown> = {}
  if (tokens.accessTokenExpiresAt) meta.accessTokenExpiresAt = tokens.accessTokenExpiresAt
  localStorage.setItem(sk.meta, JSON.stringify(meta))
}

function loadPersisted(): ApiTokens | null {
  if (!options.persist) return null
  const sk = storageKeys()
  const at = localStorage.getItem(sk.access)
  const rt = localStorage.getItem(sk.refresh)
  if (!at || !rt) return null
  let meta: any = {}
  try {
    meta = JSON.parse(localStorage.getItem(sk.meta) || '{}')
  } catch {
    meta = {}
  }
  return {
    accessToken: at,
    refreshToken: rt,
    accessTokenExpiresAt: meta.accessTokenExpiresAt ? Number(meta.accessTokenExpiresAt) : undefined,
  }
}

/* -- Token management ------------------------------------------------------ */

export function getTokens(): ApiTokens | null {
  return currentTokens
}

export function setTokens(tokens: ApiTokens | null) {
  currentTokens = tokens
  persistTokens(tokens)
  options.onTokensUpdated?.(tokens)
}

export function isAccessTokenExpiringSoon(): boolean {
  if (!currentTokens?.accessTokenExpiresAt) return false
  const now = Date.now()
  return currentTokens.accessTokenExpiresAt - now <= (options.proactiveRefreshWindowMs ?? defaultOptions.proactiveRefreshWindowMs)
}

/* -------------------------------------------------------------------------- */
/* Axios instance                                                             */
/* -------------------------------------------------------------------------- */

export const api: AxiosInstance = axios.create({
  baseURL: config.apiBase,
  timeout: 15000,
  withCredentials: false, // Ajusta según tu política de cookies
})

/* -------------------------------------------------------------------------- */
/* Refresh logic                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Ejecuta el endpoint de refresh de forma concurrente SAFE.
 */
async function performRefresh(): Promise<ApiTokens | null> {
  if (!currentTokens?.refreshToken) {
    return null
  }

  if (isRefreshing && refreshPromise) {
    return refreshPromise
  }

  isRefreshing = true
  refreshPromise = (async () => {
    try {
      const resp = await api.post<RefreshResponse>(
        options.refreshPath || defaultOptions.refreshPath,
        {
          refreshToken: currentTokens.refreshToken,
        },
        {
          // Evita que el propio refresh se auto-intercepte y dispare loops
          headers: {
            [REFRESH_GUARD_HEADER]: 'true',
          },
        }
      )

      if (!resp.data?.accessToken) {
        throw new Error('Refresh response inválida (sin accessToken)')
      }

      const newTokens: ApiTokens = {
        accessToken: resp.data.accessToken,
        refreshToken: resp.data.refreshToken || currentTokens.refreshToken,
        accessTokenExpiresAt: resp.data.accessTokenExpiresAt,
      }
      setTokens(newTokens)
      return newTokens
    } catch (err) {
      // Al fallar refresh -> tokens inválidos
      setTokens(null)
      options.onAuthLost?.('refresh_failed')
      return null
    } finally {
      isRefreshing = false
      const result = currentTokens
      // Resuelve cola
      for (const waiter of refreshQueue.splice(0)) {
        waiter.resolve(result)
      }
    }
  })()

  return refreshPromise
}

function enqueueWhileRefreshing(): Promise<ApiTokens | null> {
  return new Promise((resolve, reject) => {
    refreshQueue.push({ resolve, reject })
  })
}

/* -------------------------------------------------------------------------- */
/* Interceptor de Request                                                     */
/* -------------------------------------------------------------------------- */

api.interceptors.request.use(
  (cfg: InternalAxiosRequestConfig) => {
    // Adjuntar access token
    if (currentTokens?.accessToken) {
      cfg.headers = cfg.headers || {}
      if (!cfg.headers.Authorization) {
        cfg.headers.Authorization = `Bearer ${currentTokens.accessToken}`
      }
    }

    // Refresh proactivo (solo si no estamos ya refrescando y el request no es refresh/login)
    if (
      !isRefreshing &&
      currentTokens?.accessToken &&
      isAccessTokenExpiringSoon() &&
      !cfg.url?.includes(options.refreshPath || defaultOptions.refreshPath) &&
      !cfg.url?.includes(options.loginPath || defaultOptions.loginPath)
    ) {
      // Disparamos refresh "en background" (sin bloquear request actual).
      void performRefresh()
    }

    return cfg
  },
  (err) => Promise.reject(err)
)

/* -------------------------------------------------------------------------- */
/* Interceptor de Response                                                     */
/* -------------------------------------------------------------------------- */

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined

    const status = error.response?.status

    const isGuarded = originalRequest?.headers?.[REFRESH_GUARD_HEADER] === 'true'

    // Si es 401 y no es el refresh en sí, intentamos renovar
    if (status === 401 && originalRequest && !originalRequest._retry && !isGuarded && options.guardRefreshLoop !== false) {
      originalRequest._retry = true

      // Si ya hay un refresh en curso, espera
      if (isRefreshing) {
        const newTokens = await enqueueWhileRefreshing()
        if (!newTokens?.accessToken) {
          // No se pudo renovar
          return Promise.reject(error)
        }
        originalRequest.headers = originalRequest.headers || {}
        originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`
        return api(originalRequest)
      }

      // Ejecuta refresh
      const newTokens = await performRefresh()
      if (!newTokens || !newTokens.accessToken) {
        // Refresh falló -> logout implícito
        return Promise.reject(error)
      }

      originalRequest.headers = originalRequest.headers || {}
      originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`
      return api(originalRequest)
    }

    // Otros errores
    return Promise.reject(error)
  }
)

/* -------------------------------------------------------------------------- */
/* Auth API helpers                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Inicializa el cliente (se puede llamar varias veces para reconfigurar).
 */
export function initAxiosAuthClient(custom?: AxiosAuthClientOptions) {
  options = {
    ...defaultOptions,
    ...custom,
  }

  // Cargar tokens iniciales
  const initial = custom?.getInitialTokens?.() ?? loadPersisted()

  if (initial) {
    setTokens(initial)
  } else {
    setTokens(null)
  }
}

/**
 * Realiza login y almacena tokens.
 */
export async function login(credentials: LoginCredentials): Promise<LoginResponse> {
  const resp = await api.post<LoginResponse>(options.loginPath || defaultOptions.loginPath, credentials, {
    headers: {
      [REFRESH_GUARD_HEADER]: 'true', // Evita intercept loop si backend devuelve 401
    },
  })
  if (!resp.data?.accessToken || !resp.data?.refreshToken) {
    throw new Error('Respuesta de login inválida')
  }
  const tokens: ApiTokens = {
    accessToken: resp.data.accessToken,
    refreshToken: resp.data.refreshToken,
    accessTokenExpiresAt: resp.data.accessTokenExpiresAt,
  }
  setTokens(tokens)
  return resp.data
}

/**
 * Logout (opcional: invoca endpoint backend si existe).
 */
export async function logout(callEndpoint = true) {
  if (callEndpoint) {
    try {
      await api.post(options.logoutPath || defaultOptions.logoutPath, {}, { headers: { [REFRESH_GUARD_HEADER]: 'true' } })
    } catch {
      // ignoramos error en logout para robustez
    }
  }
  setTokens(null)
  options.onAuthLost?.('logout')
}

/**
 * Fuerza un refresh manual (ej: acción de store).
 */
export async function forceRefresh(): Promise<ApiTokens | null> {
  return performRefresh()
}

/**
 * Verifica si existe sesión válida (heurística).
 */
export function isAuthenticated(): boolean {
  return !!currentTokens?.accessToken
}

/**
 * Invalida tokens sin hacer logout remoto.
 */
export function clearTokens() {
  setTokens(null)
  options.onAuthLost?.('invalid_tokens')
}

/* -------------------------------------------------------------------------- */
/* Shorthand helpers HTTP (tipados genéricos)                                */
/* -------------------------------------------------------------------------- */

export async function apiGet<T = unknown>(url: string, cfg?: AxiosRequestConfig) {
  const resp = await api.get<T>(url, cfg)
  return resp.data
}
export async function apiPost<T = unknown, B = any>(url: string, body?: B, cfg?: AxiosRequestConfig) {
  const resp = await api.post<T>(url, body, cfg)
  return resp.data
}
export async function apiPut<T = unknown, B = any>(url: string, body?: B, cfg?: AxiosRequestConfig) {
  const resp = await api.put<T>(url, body, cfg)
  return resp.data
}
export async function apiPatch<T = unknown, B = any>(url: string, body?: B, cfg?: AxiosRequestConfig) {
  const resp = await api.patch<T>(url, body, cfg)
  return resp.data
}
export async function apiDelete<T = unknown>(url: string, cfg?: AxiosRequestConfig) {
  const resp = await api.delete<T>(url, cfg)
  return resp.data
}

/* -------------------------------------------------------------------------- */
/* Auto-init por defecto (puedes quitar si prefieres hacerlo manual)          */
/* -------------------------------------------------------------------------- */

initAxiosAuthClient()

/* -------------------------------------------------------------------------- */
/* Ejemplo de integración con user store (referencia)                         */
/* -------------------------------------------------------------------------- */
/*
import { useUserStore } from '@/stores/user';
import { initAxiosAuthClient, login, logout } from '@/services/http/axiosClient';

const userStore = useUserStore();

initAxiosAuthClient({
  onTokensUpdated(tokens) {
    if (!tokens) {
      userStore.setToken(null);
      return;
    }
    userStore.setToken(tokens.accessToken); // podrías extender store para refreshToken
  },
  onAuthLost(reason) {
    console.info('[AuthLost]', reason);
    userStore.logout();
  }
});

// Luego en una acción:
await login({ email: 'dev@example.com', password: 'secret' });
*/

/* -------------------------------------------------------------------------- */
/* Fin                                                                        */
/* -------------------------------------------------------------------------- */
