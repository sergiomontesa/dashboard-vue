/**
 * user.ts
 * -----------------------------------------------------------------------------
 * Pinia Store: Gestión de perfil de usuario (DOMINIO ÚNICAMENTE).
 *
 * Responsabilidades:
 *  - Almacenar y exponer el perfil del usuario (UserProfile).
 *  - Refrescar el perfil desde la API (/users/me) cuando sea necesario.
 *  - Actualización parcial optimista del perfil (updateProfile).
 *  - Persistir el perfil en localStorage para recuperación rápida tras recarga.
 *  - Reaccionar a eventos globales emitidos por el flujo de autenticación:
 *      - auth:login  -> adopta perfil si viene en detail.user, si no intenta fetch.
 *      - auth:logout -> limpia el perfil.
 *      - auth:lost   -> limpia el perfil (expiración / refresh fallido).
 *
 * NO maneja:
 *  - Tokens (login/logout/refresh) -> eso vive en src/stores/auth.ts y axiosClient.
 *  - Permisos / roles (estos están en permissions.ts).
 *
 * Silent retry logic:
 *  - refreshProfile() intenta una vez GET /users/me
 *  - Si recibe 401 hace un intento silencioso de forceRefresh()
 *  - Luego vuelve a intentar una segunda vez GET /users/me
 *  - Si vuelve a fallar, registra en consola (solo en DEV) y no cambia a estado error
 *    para no degradar la UX (permanece en el estado previo).
 *
 * Eventos esperados (emitidos por auth store / axios client):
 *  - window.dispatchEvent(new CustomEvent('auth:login',  { detail: { user } }))
 *  - window.dispatchEvent(new CustomEvent('auth:logout'))
 *  - window.dispatchEvent(new CustomEvent('auth:lost',   { detail: { reason } }))
 *
 * -----------------------------------------------------------------------------
 */

import { defineStore } from 'pinia'
import { ref, computed, reactive } from 'vue'
import { apiGet, apiPatch, forceRefresh, isAuthenticated as authIsAuthenticated } from '@/services/http/axiosClient'

/* -------------------------------------------------------------------------- */
/* Tipos                                                                      */
/* -------------------------------------------------------------------------- */

export interface UserProfile {
  id: string
  email: string
  name: string
  avatarUrl?: string | null
  role?: string
  // Campos adicionales de dominio (equipos, preferencias extendidas, etc.)
  [key: string]: unknown
}

export type UserStoreStatus = 'idle' | 'loading' | 'ready' | 'error'

/* -------------------------------------------------------------------------- */
/* Constantes                                                                 */
/* -------------------------------------------------------------------------- */

const LS_PROFILE_KEY = 'user:profile'

/* -------------------------------------------------------------------------- */
/* Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function persistProfile(profile: UserProfile | null) {
  try {
    if (!profile) {
      localStorage.removeItem(LS_PROFILE_KEY)
    } else {
      localStorage.setItem(LS_PROFILE_KEY, JSON.stringify(profile))
    }
  } catch {
    /* noop */
  }
}

/* -------------------------------------------------------------------------- */
/* Store                                                                      */
/* -------------------------------------------------------------------------- */

export const useUserStore = defineStore('user', () => {
  // Estado base
  const status = ref<UserStoreStatus>('idle')
  const error = ref<string | null>(null)
  const profile = ref<UserProfile | null>(null)

  // Control de concurrencia
  const _inFlight = reactive<{
    refresh?: Promise<void>
    update?: Promise<void>
  }>({})

  /* ---------------------------------- Getters ---------------------------------- */

  const hasProfile = computed(() => !!profile.value)

  const displayName = computed(() => profile.value?.name || profile.value?.email || 'Usuario')

  const initials = computed(() => {
    const base = profile.value?.name || profile.value?.email || ''
    return base
      .split(/[\s@._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('')
  })

  /* ---------------------------------- Acciones ---------------------------------- */

  function setProfile(next: UserProfile | null) {
    profile.value = next
    persistProfile(profile.value)
    status.value = next ? 'ready' : 'idle'
  }

  function loadFromStorage() {
    const stored = safeParse<UserProfile>(localStorage.getItem(LS_PROFILE_KEY))
    if (stored) {
      profile.value = stored
      status.value = 'ready'
    } else {
      profile.value = null
      status.value = 'idle'
    }
  }

  /**
   * Refresca el perfil desde la API (/users/me) con “silent retry” en caso de 401:
   *  1. GET /users/me
   *  2. Si 401 -> forceRefresh() -> segundo GET /users/me
   *  3. Si vuelve a fallar se registra en consola (dev) y se conserva estado previo.
   */
  async function refreshProfile(force = false): Promise<void> {
    if (!authIsAuthenticated()) return
    if (_inFlight.refresh && !force) return _inFlight.refresh

    const prevStatus = status.value
    if (status.value === 'idle') status.value = 'loading'
    error.value = null

    const task = (async () => {
      try {
        // Primer intento
        try {
          const data = await apiGet<UserProfile>('/users/me')
          profile.value = data
          persistProfile(profile.value)
          status.value = 'ready'
          return
        } catch (err: any) {
          const code = err?.response?.status ?? err?.status
          if (code !== 401) {
            // Error diferente a 401: degradamos a error temporal que puede resolverse
            if (import.meta.env.DEV) {
              // eslint-disable-next-line no-console
              console.warn('[userStore] refreshProfile error (no 401):', err)
            }
            // Dejamos status como estaba (si era ready lo conservamos)
            status.value = prevStatus
            return
          }

          // Intento silencioso de refresh de token
          try {
            await forceRefresh()
          } catch {
            /* silencio: si falla, seguimos con segundo intento que también fallará */
          }

          // Segundo intento tras refresh
          try {
            const data = await apiGet<UserProfile>('/users/me')
            profile.value = data
            persistProfile(profile.value)
            status.value = 'ready'
          } catch (err2) {
            if (import.meta.env.DEV) {
              // eslint-disable-next-line no-console
              console.warn('[userStore] refreshProfile retry (tras refresh) falló:', err2)
            }
            // Mantener estado previo (no romper la UI)
            status.value = prevStatus
          }
        }
      } finally {
        _inFlight.refresh = undefined
      }
    })()

    _inFlight.refresh = task
    return task
  }

  /**
   * Actualiza parcialmente el perfil local (optimista) y opcionalmente lo persiste remoto.
   * Si falla el PATCH remoto se revierte el cambio local.
   */
  async function updateProfile(patch: Partial<UserProfile>, persistRemote = false): Promise<void> {
    if (!profile.value) return
    if (_inFlight.update) await _inFlight.update

    const previous = { ...profile.value }
    profile.value = { ...profile.value, ...patch }
    persistProfile(profile.value)

    if (!persistRemote) return

    const task = (async () => {
      try {
        await apiPatch(`/users/${previous.id}`, patch)
      } catch (err) {
        profile.value = previous
        persistProfile(profile.value)
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.warn('[userStore] updateProfile revert due to error:', err)
        }
        throw err
      } finally {
        _inFlight.update = undefined
      }
    })()

    _inFlight.update = task
    return task
  }

  /* ---------------------------------- Eventos Auth ---------------------------------- */

  if (typeof window !== 'undefined') {
    window.addEventListener('auth:login', (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (detail?.user) {
        setProfile(detail.user as UserProfile)
      } else {
        // Si no vino el perfil en login, intenta cargarlo.
        void refreshProfile(true)
      }
    })

    const clearHandler = () => {
      setProfile(null)
    }

    window.addEventListener('auth:logout', clearHandler)
    window.addEventListener('auth:lost', clearHandler)
  }

  /* ---------------------------------- Init ---------------------------------- */

  loadFromStorage()

  /* ---------------------------------- API Pública ---------------------------------- */

  return {
    // State
    status,
    error,
    profile,

    // Getters
    hasProfile,
    displayName,
    initials,

    // Actions
    setProfile,
    loadFromStorage,
    refreshProfile,
    updateProfile,
  }
})

/* -------------------------------------------------------------------------- */
/* Ejemplo de uso (referencia)                                                */
/* -------------------------------------------------------------------------- */
/*
import { useUserStore } from '@/stores/user';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const user = useUserStore();

await auth.login({ email: 'dev@example.com', password: 'secret' });
// Si login no devolvió 'user' en la respuesta:
await user.refreshProfile();

console.log(user.displayName);
await user.updateProfile({ name: 'Nuevo Nombre' }, true);
*/
