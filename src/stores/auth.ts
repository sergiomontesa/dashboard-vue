/**
 * auth.ts
 * -----------------------------------------------------------------------------
 * Pinia Store: Autenticación (tokens y flujo base)
 *
 * Objetivo:
 *  - Centralizar la gestión de tokens (access + refresh + expiración)
 *  - Delegar comunicación HTTP y lógica de refresh automático al cliente Axios:
 *      src/services/http/axiosClient.ts
 *  - Proveer un API claro para:
 *      - login(credentials)
 *      - logout()
 *      - refresh(force?)
 *      - clearTokens()
 *      - ensureFreshToken() (refresh proactivo si está cerca de expirar)
 *  - Exponer estado reactivo (status, error, tokens, expiración...)
 *  - Evitar que el store de dominio de usuario (user.ts) tenga lógica de autenticación.
 *
 * NOTAS:
 *  - Este store NO guarda perfil de usuario. Sólo tokens.
 *  - El user store puede escuchar cambios (por ejemplo, llamando a refreshProfile tras login).
 *  - Si ya inicializaste el axiosAuthClient en otro lugar, elimina esa inicialización
 *    para que sea responsabilidad de este store (evitas doble init).
 *
 * Endpoints asumidos (ajusta en axiosClient si difieren):
 *  - POST /auth/login -> { accessToken, refreshToken, user?, accessTokenExpiresAt? }
 *  - POST /auth/refresh -> { accessToken, refreshToken?, accessTokenExpiresAt? }
 *  - POST /auth/logout
 *
 * Estados (status):
 *  - 'idle'            : No autenticado, sin intento en curso.
 *  - 'authenticating'  : Proceso de login en progreso.
 *  - 'authenticated'   : Tokens presentes y válidos (o no se ha verificado expiración todavía).
 *  - 'refreshing'      : Forzando refresh manual.
 *  - 'error'           : Error de login / refresh manual.
 *
 * -----------------------------------------------------------------------------
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  initAxiosAuthClient,
  login as apiLogin,
  logout as apiLogout,
  forceRefresh,
  getTokens,
  setTokens,
  isAuthenticated as clientIsAuthenticated,
  isAccessTokenExpiringSoon,
  type LoginCredentials as BaseCredentials,
  type ApiTokens,
} from '@/services/http/axiosClient'

/* -------------------------------------------------------------------------- */
/* Tipos                                                                      */
/* -------------------------------------------------------------------------- */

export interface AuthCredentials extends BaseCredentials {
  // Extiende si tu backend requiere campos adicionales (ej: otpCode, tenantId, etc.)
  otpCode?: string
  tenantId?: string
}

export type AuthStatus = 'idle' | 'authenticating' | 'authenticated' | 'refreshing' | 'error'

interface RefreshState {
  inFlight: Promise<ApiTokens | null> | null
  lastStartedAt: number | null
}

/* -------------------------------------------------------------------------- */
/* Utilidades internas                                                        */
/* -------------------------------------------------------------------------- */

const DEFAULT_PROACTIVE_WINDOW_MS = 15_000

/**
 * Comprueba tiempo restante de expiración (si el backend envió accessTokenExpiresAt),
 * retorna null si no existe metadato.
 */
function msUntilExpiry(tokens: ApiTokens | null): number | null {
  if (!tokens?.accessTokenExpiresAt) return null
  return tokens.accessTokenExpiresAt - Date.now()
}

let _initialized = false

/* -------------------------------------------------------------------------- */
/* Store                                                                      */
/* -------------------------------------------------------------------------- */

export const useAuthStore = defineStore('auth', () => {
  const status = ref<AuthStatus>('idle')
  const error = ref<string | null>(null)

  // Sombra local (cache) de tokens (leídos/actualizados desde cliente Axios)
  const accessToken = ref<string | null>(null)
  const refreshToken = ref<string | null>(null)
  const accessTokenExpiresAt = ref<number | undefined>(undefined)

  // Control de refresh manual para evitar carreras
  const refreshState = ref<RefreshState>({
    inFlight: null,
    lastStartedAt: null,
  })

  /* ---------------------------------- Getters ---------------------------------- */

  const isAuthenticated = computed<boolean>(() => clientIsAuthenticated() && !!accessToken.value)
  const timeToExpiryMs = computed<number | null>(() => msUntilExpiry(currentTokens()))
  const willExpireSoon = computed<boolean>(() => {
    if (!isAuthenticated.value) return false
    return isAccessTokenExpiringSoon()
  })

  const bearerAuthorizationHeader = computed<string | null>(() => (accessToken.value ? `Bearer ${accessToken.value}` : null))

  function currentTokens(): ApiTokens | null {
    const t = getTokens()
    if (!t) return null
    return {
      accessToken: t.accessToken,
      refreshToken: t.refreshToken,
      accessTokenExpiresAt: t.accessTokenExpiresAt,
    }
  }

  /* ---------------------------------- Sync Helpers ----------------------------- */

  function syncFromClientTokens() {
    const t = getTokens()
    if (t) {
      accessToken.value = t.accessToken
      refreshToken.value = t.refreshToken
      accessTokenExpiresAt.value = t.accessTokenExpiresAt
      if (status.value === 'idle') status.value = 'authenticated'
    } else {
      accessToken.value = null
      refreshToken.value = null
      accessTokenExpiresAt.value = undefined
      if (status.value !== 'authenticating') status.value = 'idle'
    }
  }

  function clearLocalTokenState() {
    accessToken.value = null
    refreshToken.value = null
    accessTokenExpiresAt.value = undefined
  }

  /* ---------------------------------- Actions ---------------------------------- */

  /**
   * Inicializa una única vez los interceptores y callbacks.
   * Se puede volver a invocar con nuevas opciones (ej: onAuthLost custom).
   */
  function initialize() {
    if (_initialized) {
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.info('[auth] initialize() ignorado: ya se ejecutó')
      }
      syncFromClientTokens()
      return
    }

    initAxiosAuthClient({
      onTokensUpdated(tokens) {
        if (!tokens) {
          clearLocalTokenState()
          if (status.value === 'authenticated') {
            status.value = 'idle'
          }
        } else {
          accessToken.value = tokens.accessToken
          refreshToken.value = tokens.refreshToken
          accessTokenExpiresAt.value = tokens.accessTokenExpiresAt
          if (status.value === 'idle') {
            status.value = 'authenticated'
          }
        }
      },
      onAuthLost(reason) {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.warn('[auth] Sesión perdida:', reason)
        }
        clearLocalTokenState()
        status.value = 'idle'
        error.value = reason === 'refresh_failed' ? 'La sesión ha expirado (refresh falló).' : null

        // Emite un evento global (opcional) que otros módulos pueden escuchar
        window.dispatchEvent(new CustomEvent('auth:lost', { detail: { reason } }))
      },
    })

    syncFromClientTokens()
    _initialized = true
  }

  /**
   * Login: utiliza el endpoint central. Guarda el perfil (si viene) en el store user (externo)
   * desde fuera (este store no acopla con user para evitar ciclo).
   */
  async function login(credentials: AuthCredentials) {
    if (status.value === 'authenticating') {
      return
    }
    status.value = 'authenticating'
    error.value = null

    try {
      const resp = await apiLogin(credentials)
      // Si la respuesta trae usuario, el store user (externo) debería capturarlo.
      if (!resp.accessToken || !resp.refreshToken) {
        throw new Error('Respuesta de login inválida')
      }
      syncFromClientTokens()
      status.value = 'authenticated'
      // Emitir evento que el user store podría escuchar (opcional)
      window.dispatchEvent(new CustomEvent('auth:login', { detail: { user: resp.user } }))
    } catch (e: any) {
      status.value = 'error'
      clearLocalTokenState()
      setTokens(null)
      error.value = e?.message || 'Error de autenticación'
      throw e
    }
  }

  /**
   * Logout (llama a endpoint y limpia tokens).
   */
  async function logout() {
    try {
      await apiLogout(true)
    } finally {
      clearLocalTokenState()
      setTokens(null)
      status.value = 'idle'
      error.value = null
      window.dispatchEvent(new CustomEvent('auth:logout'))
    }
  }

  /**
   * Refresh manual (por lo general es automático vía interceptores).
   */
  async function refresh(force = false) {
    if (!isAuthenticated.value) return null

    if (refreshState.value.inFlight) {
      return refreshState.value.inFlight
    }

    if (!force && !willExpireSoon.value) {
      return currentTokens()
    }

    status.value = 'refreshing'
    error.value = null

    const task = (async () => {
      try {
        const tokens = await forceRefresh()
        syncFromClientTokens()
        if (!tokens?.accessToken) {
          status.value = 'idle'
          return null
        }
        status.value = 'authenticated'
        return tokens
      } catch (e: any) {
        status.value = 'error'
        error.value = e?.message || 'Error al refrescar token'
        clearLocalTokenState()
        return null
      } finally {
        refreshState.value.inFlight = null
      }
    })()

    refreshState.value.inFlight = task
    refreshState.value.lastStartedAt = Date.now()
    return task
  }

  /**
   * Garantiza un access token válido si está por expirar (proactivo).
   */
  async function ensureFreshToken() {
    if (!isAuthenticated.value) return
    if (willExpireSoon.value) {
      await refresh(true)
    }
  }

  /**
   * Permite inyectar tokens externos (ej: SSR / hydrate).
   */
  function adoptExternalTokens(tokens: ApiTokens | null) {
    setTokens(tokens)
    syncFromClientTokens()
    if (tokens) {
      status.value = 'authenticated'
    } else {
      status.value = 'idle'
    }
  }

  /**
   * Invalida tokens localmente sin logout remoto (por ejemplo, forzar re-login).
   */
  function clearTokens() {
    setTokens(null)
    clearLocalTokenState()
    status.value = 'idle'
    error.value = null
  }

  /* ---------------------------------- Init ---------------------------------- */
  initialize()

  return {
    // State
    status,
    error,
    accessToken,
    refreshToken,
    accessTokenExpiresAt,

    // Derived
    isAuthenticated,
    timeToExpiryMs,
    willExpireSoon,
    bearerAuthorizationHeader,

    // Actions
    initialize,
    login,
    logout,
    refresh,
    ensureFreshToken,
    adoptExternalTokens,
    clearTokens,
  }
})

/* -------------------------------------------------------------------------- */
/* Ejemplo de uso (referencia rápida)                                         */
/* -------------------------------------------------------------------------- */
/*
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();

// Login:
await auth.login({ email: 'dev@example.com', password: 'secret' });

// Token actual:
console.log(auth.accessToken);

// Forzar refresh manual:
await auth.refresh(true);

// Asegurar token fresco antes de realizar una acción crítica:
await auth.ensureFreshToken();

// Logout:
await auth.logout();
*/
