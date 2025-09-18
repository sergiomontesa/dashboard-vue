/**
 * Centralized environment & API configuration helper.
 *
 * This module normalizes all environment-related values your app needs
 * (BASE URL, API endpoints, current environment, feature flags, etc.)
 *
 * Sources of truth (precedence order):
 *  1. Compile-time injected constants (defined in vite.config.ts -> define)
 *     - __APP_ENV__, __API_BASE__, __AUTH_API__, __ANALYTICS_API__
 *  2. import.meta.env.VITE_* variables (runtime-safe & typed by Vite)
 *  3. Internal fallback defaults
 *
 * All consumer code should import from here instead of reading
 * import.meta.env.* directly. This guarantees consistent formatting
 * (e.g., trailing slashes) and a single place to add validation.
 */

/* ---------------------------------------------------------
 * Type Declarations for injected constants (compile-time)
 * ------------------------------------------------------- */
declare const __APP_ENV__: string | undefined
declare const __API_BASE__: string | undefined
declare const __AUTH_API__: string | undefined
declare const __ANALYTICS_API__: string | undefined

interface RawEnv {
  APP_ENV?: string
  VITE_BASE_URL?: string
  VITE_API_BASE?: string
  VITE_AUTH_API?: string
  VITE_ANALYTICS_API?: string
  [k: string]: any
}

export type AppRuntimeEnv = 'development' | 'staging' | 'test' | 'production' | 'unknown'

export interface AppConfig {
  /**
   * Normalized application environment (development | staging | test | production).
   */
  appEnv: AppRuntimeEnv
  /**
   * Base public path the SPA is served from (Vite's base). Always ends with slash.
   */
  baseUrl: string
  /**
   * Primary backend API base endpoint. Always ends with slash.
   */
  apiBase: string
  /**
   * Authentication service base endpoint (optional). Ends with slash if present.
   */
  authApi: string | null
  /**
   * Analytics / telemetry endpoint (optional). Ends with slash if present.
   */
  analyticsApi: string | null
  /**
   * Raw environment snapshot (for debugging / logging).
   */
  raw: RawEnv
  /**
   * Convenience: true if NODE_ENV-like behavior is prod (i.e. appEnv === 'production').
   */
  isProd: boolean
  isDev: boolean
  isStaging: boolean
  isTest: boolean
}

/* ---------------------------------------------------------
 * Internal utilities
 * ------------------------------------------------------- */

/**
 * Ensures a value ends with a single '/'.
 */
function withTrailingSlash(value: string | undefined | null): string {
  if (!value) return ''
  return value.endsWith('/') ? value : value + '/'
}

/**
 * Basic heuristic normalization for environment name.
 */
function normalizeEnv(env?: string): AppRuntimeEnv {
  if (!env) return 'unknown'
  const lower = env.toLowerCase()
  if (['dev', 'development', 'local'].includes(lower)) return 'development'
  if (['stage', 'staging'].includes(lower)) return 'staging'
  if (['test', 'testing', 'ci'].includes(lower)) return 'test'
  if (['prod', 'production'].includes(lower)) return 'production'
  return 'unknown'
}

/**
 * Pick first non-empty candidate.
 */
function firstDefined<T>(...candidates: (T | undefined | null)[]): T | undefined {
  return candidates.find((v) => v !== undefined && v !== null)
}

/* ---------------------------------------------------------
 * Raw environment extraction
 * ------------------------------------------------------- */
const raw: RawEnv = {
  APP_ENV: firstDefined(__APP_ENV__, (import.meta as any).env?.APP_ENV),
  VITE_BASE_URL: (import.meta as any).env?.VITE_BASE_URL,
  VITE_API_BASE: firstDefined(__API_BASE__, (import.meta as any).env?.VITE_API_BASE),
  VITE_AUTH_API: firstDefined(__AUTH_API__, (import.meta as any).env?.VITE_AUTH_API),
  VITE_ANALYTICS_API: firstDefined(__ANALYTICS_API__, (import.meta as any).env?.VITE_ANALYTICS_API),
}

/* ---------------------------------------------------------
 * Fallback defaults (adjust as needed)
 * ------------------------------------------------------- */
const DEFAULTS = {
  apiBase: '/api/',
  authApi: null as string | null,
  analyticsApi: null as string | null,
  baseUrl: '/',
}

/* ---------------------------------------------------------
 * Build the normalized configuration
 * ------------------------------------------------------- */
const appEnv: AppRuntimeEnv = normalizeEnv(raw.APP_ENV || (import.meta as any).env?.MODE)

/**
 * Returns a non-empty string or fallback.
 */
function resolvedOr<T extends string | null>(value: string | undefined | null, fallback: T): T | string {
  return value && value.trim().length > 0 ? value : fallback
}

const baseUrl = withTrailingSlash(resolvedOr(raw.VITE_BASE_URL, DEFAULTS.baseUrl))

const apiBase = withTrailingSlash(resolvedOr(raw.VITE_API_BASE, DEFAULTS.apiBase))

const authApi = (() => {
  const v = resolvedOr(raw.VITE_AUTH_API, DEFAULTS.authApi)
  return v ? withTrailingSlash(v) : null
})()

const analyticsApi = (() => {
  const v = resolvedOr(raw.VITE_ANALYTICS_API, DEFAULTS.analyticsApi)
  return v ? withTrailingSlash(v) : null
})()

/**
 * Immutable configuration object.
 */
export const config: AppConfig = Object.freeze({
  appEnv,
  baseUrl,
  apiBase,
  authApi,
  analyticsApi,
  raw: { ...raw },
  isProd: appEnv === 'production',
  isDev: appEnv === 'development',
  isStaging: appEnv === 'staging',
  isTest: appEnv === 'test',
})

/* ---------------------------------------------------------
 * Developer Diagnostics (only in dev)
 * ------------------------------------------------------- */
if (config.isDev) {
  // Warn on suspicious values
  const warnings: string[] = []

  if (!raw.VITE_API_BASE) {
    warnings.push('[env] VITE_API_BASE no está definido. Usando fallback: ' + config.apiBase)
  }
  if (config.apiBase === '/' || config.apiBase === '//') {
    warnings.push('[env] apiBase parece apuntar a raíz "/". ¿Es intencional?')
  }
  if (config.authApi && config.authApi === config.apiBase) {
    warnings.push('[env] authApi coincide exactamente con apiBase; podrías querer endpoints separados.')
  }

  if (warnings.length) {
    // eslint-disable-next-line no-console
    console.groupCollapsed('%c[Env Diagnostics]', 'color:#2563eb;font-weight:600;')
    warnings.forEach((w) => console.warn(w))
    // eslint-disable-next-line no-console
    console.table(config)
    // eslint-disable-next-line no-console
    console.groupEnd()
  }
}

/* ---------------------------------------------------------
 * Helper accessors
 * ------------------------------------------------------- */

/**
 * Shallow read-only accessor (helps with tree-shaking if partially imported).
 */
export function getConfig(): AppConfig {
  return config
}

/**
 * Build a full URL for the primary API combining apiBase and path segments.
 * Ensures there is exactly one slash between segments.
 */
export function buildApiUrl(...segments: string[]): string {
  const base = config.apiBase
  return (
    base +
    segments
      .map((s) => s.replace(/^\/+|\/+$/g, ''))
      .filter(Boolean)
      .join('/')
  )
}

/**
 * Build a full URL for the auth API (throws if not configured).
 */
export function buildAuthUrl(...segments: string[]): string {
  if (!config.authApi) {
    throw new Error('[env] authApi no está configurado.')
  }
  return (
    config.authApi +
    segments
      .map((s) => s.replace(/^\/+|\/+$/g, ''))
      .filter(Boolean)
      .join('/')
  )
}

/**
 * Build a full URL for the analytics API (throws if not configured).
 */
export function buildAnalyticsUrl(...segments: string[]): string {
  if (!config.analyticsApi) {
    throw new Error('[env] analyticsApi no está configurado.')
  }
  return (
    config.analyticsApi +
    segments
      .map((s) => s.replace(/^\/+|\/+$/g, ''))
      .filter(Boolean)
      .join('/')
  )
}

/* ---------------------------------------------------------
 * Example usage (remove or comment out in production)
 * ------------------------------------------------------- */
/*
import { buildApiUrl } from '@/config/env';
fetch(buildApiUrl('users', 'me'));
*/
