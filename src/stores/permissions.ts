/**
 * permissions.ts
 * -----------------------------------------------------------------------------
 * Pinia Store: Gestión de roles y scopes (permisos) para la aplicación.
 *
 * Objetivos:
 *  - Mantener roles y scopes del usuario autenticado.
 *  - Resolver herencia de roles (role A hereda de B y C, etc.).
 *  - Calcular el conjunto efectivo de scopes resultante (roles + grants directos).
 *  - Permitir registro dinámico de definiciones de roles (estáticas y remotas).
 *  - Ofrecer helpers para chequear permisos (hasScope, hasAnyScope, hasRole, etc.).
 *  - Persistir (opcionalmente) roles directos asignados + grants locales en localStorage.
 *  - Reaccionar a eventos globales de autenticación (auth:login / auth:logout / auth:lost).
 *
 * Suposiciones mínimas:
 *  - El backend puede exponer /users/me/permissions (o configurable) devolviendo:
 *      {
 *        roles: string[];
 *        scopes: string[];
 *      }
 *    donde "scopes" son grants adicionales directos (no provenientes de roles).
 *
 * NOTAS:
 *  - Las definiciones de roles pueden registrarse antes o después del login.
 *  - Si hay herencias cíclicas se detectan y se ignoran las aristas problemáticas.
 *  - Para compatibilidad con SSR/hidratación, las funciones no acceden a window
 *    hasta que se ejecuta onMounted implícito (aquí se usa solo si existe localStorage).
 *
 * Eventos escuchados:
 *  - auth:login  -> (detail.user?.roles / detail.user?.scopes si vienen)
 *  - auth:logout -> limpia permisos de usuario
 *  - auth:lost   -> limpia permisos de usuario
 *
 * Persistencia:
 *  - Se guarda sólo el estado "userRoles" y "directUserScopes" (grants manuales),
 *    no las definiciones de roles (que se suponen registradas en código o recargables).
 *
 * -----------------------------------------------------------------------------
 */

import { defineStore } from 'pinia'
import { ref, reactive, computed } from 'vue'
import { apiGet } from '@/services/http/axiosClient'

/* -------------------------------------------------------------------------- */
/* Tipos                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Definición básica de un rol antes de ser resuelto.
 */
export interface RoleDefinition {
  id: string
  label?: string
  /**
   * Lista de roles de los que hereda (sus scopes se añaden).
   */
  inherits?: string[]
  /**
   * Scopes directos que aporta este rol.
   */
  scopes?: string[]
  /**
   * Metadatos arbitrarios (opcional).
   */
  meta?: Record<string, unknown>
}

/**
 * Versión resuelta internamente (incluye scopes efectivos).
 */
interface ResolvedRole {
  id: string
  label?: string
  /**
   * Set final de scopes directos + heredados.
   */
  effectiveScopes: Set<string>
  /**
   * Ancestros directos (para referencia / debugging).
   */
  inherits: string[]
  /**
   * Scopes declarados directamente (sin herencias).
   */
  ownScopes: Set<string>
  meta?: Record<string, unknown>
}

/**
 * Respuesta típica del endpoint de permisos del backend.
 * Ajusta si tu API difiere.
 */
export interface LoadPermissionsResponse {
  roles: string[]
  scopes: string[]
  // Campo opcional si backend también devuelve definiciones de roles dinámicas
  roleDefinitions?: RoleDefinition[]
}

/**
 * Estado del store.
 */
type PermissionsStatus = 'idle' | 'loading' | 'ready' | 'error'

/* -------------------------------------------------------------------------- */
/* Constantes / Configuración                                                  */
/* -------------------------------------------------------------------------- */

const LS_KEY = 'permissions:v1'
const DEFAULT_ENDPOINT = '/users/me/permissions'
const LOAD_TTL_MS = 60_000 // Evitar spam de carga si se llama repetidamente (1 min)

/* -------------------------------------------------------------------------- */
/* Utilidades internas                                                         */
/* -------------------------------------------------------------------------- */

interface PersistShape {
  roles: string[]
  scopes: string[]
  ts: number
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function persistState(roles: string[], scopes: string[]) {
  try {
    const data: PersistShape = {
      roles,
      scopes,
      ts: Date.now(),
    }
    localStorage.setItem(LS_KEY, JSON.stringify(data))
  } catch {
    /* swallow */
  }
}

function loadPersistedState(): PersistShape | null {
  try {
    return safeParse<PersistShape>(localStorage.getItem(LS_KEY))
  } catch {
    return null
  }
}

/**
 * Detecta ciclos y resuelve roles con herencia.
 * Estrategia:
 *  - DFS con detección de ciclos
 *  - Acumulación de scopes en un Set
 */
function resolveRoles(defs: Map<string, RoleDefinition>): Map<string, ResolvedRole> {
  const resolved = new Map<string, ResolvedRole>()
  const visiting = new Set<string>()
  const visited = new Set<string>()

  function dfs(roleId: string, trail: string[]): Set<string> {
    const def = defs.get(roleId)
    if (!def) return new Set()

    if (visiting.has(roleId)) {
      // Ciclo detectado
      // eslint-disable-next-line no-console
      console.warn('[permissions] Ciclo de herencia detectado:', [...trail, roleId].join(' -> '))
      return new Set() // ignoramos para evitar loops
    }

    if (visited.has(roleId)) {
      return resolved.get(roleId)?.effectiveScopes ?? new Set()
    }

    visiting.add(roleId)
    const ownScopes = new Set(def.scopes ?? [])
    const inherits = def.inherits ?? []

    const aggregate = new Set(ownScopes)

    for (const parent of inherits) {
      const parentScopes = dfs(parent, [...trail, roleId])
      for (const s of parentScopes) aggregate.add(s)
    }

    visiting.delete(roleId)
    visited.add(roleId)

    resolved.set(roleId, {
      id: def.id,
      label: def.label,
      inherits,
      ownScopes,
      effectiveScopes: aggregate,
      meta: def.meta,
    })

    return aggregate
  }

  for (const id of defs.keys()) {
    if (!visited.has(id)) {
      dfs(id, [])
    }
  }

  return resolved
}

/* -------------------------------------------------------------------------- */
/* Store principal                                                             */
/* -------------------------------------------------------------------------- */

export const usePermissionsStore = defineStore('permissions', () => {
  /**
   * Definiciones registradas (rolId -> RoleDefinition).
   * Se pueden registrar antes / después de autenticación.
   */
  const roleDefinitions = reactive<Map<string, RoleDefinition>>(new Map())

  /**
   * Versión resuelta interna (rolId -> ResolvedRole).
   */
  const resolvedRoles = ref<Map<string, ResolvedRole>>(new Map())

  /**
   * Roles asignados directamente al usuario (sin expansión).
   * (Se sumarán herencias y scopes al calcular scopes efectivos).
   */
  const userRoles = ref<Set<string>>(new Set())

  /**
   * Scopes directos concedidos al usuario (fuera de roles).
   */
  const directUserScopes = ref<Set<string>>(new Set())

  /**
   * Scopes efectivos (roles + herencias + directUserScopes).
   */
  const effectiveScopes = ref<Set<string>>(new Set())

  /**
   * Estado general.
   */
  const status = ref<PermissionsStatus>('idle')
  const error = ref<string | null>(null)

  /**
   * Control de carga remota (evitar llamadas redundantes).
   */
  const lastLoadedAt = ref<number | null>(null)
  const loadInFlight = ref<Promise<void> | null>(null)

  /* ---------------------------------- Computed ---------------------------------- */

  const allRoleIds = computed(() => Array.from(roleDefinitions.keys()))
  const allScopes = computed(() => {
    const acc = new Set<string>()
    for (const r of resolvedRoles.value.values()) {
      for (const s of r.effectiveScopes) acc.add(s)
    }
    for (const s of directUserScopes.value) acc.add(s)
    return Array.from(acc)
  })

  const hasAnyRole = (roles: string[] | Set<string>): boolean => {
    for (const r of roles) if (userRoles.value.has(r)) return true
    return false
  }

  const hasAllRoles = (roles: string[] | Set<string>): boolean => {
    for (const r of roles) if (!userRoles.value.has(r)) return false
    return true
  }

  const hasRole = (roleId: string): boolean => userRoles.value.has(roleId)

  const hasScope = (scope: string): boolean => effectiveScopes.value.has(scope)
  const hasAnyScope = (scopes: string[] | Set<string>): boolean => {
    for (const s of scopes) if (effectiveScopes.value.has(s)) return true
    return false
  }
  const hasAllScopes = (scopes: string[] | Set<string>): boolean => {
    for (const s of scopes) if (!effectiveScopes.value.has(s)) return false
    return true
  }

  /* ---------------------------------- Functions --------------------------------- */

  function registerRole(def: RoleDefinition) {
    if (!def.id) throw new Error('RoleDefinition.id requerido')
    roleDefinitions.set(def.id, {
      id: def.id,
      label: def.label,
      inherits: def.inherits ?? [],
      scopes: def.scopes ?? [],
      meta: def.meta,
    })
    recomputeResolved()
  }

  function registerRoles(defs: RoleDefinition[]) {
    for (const d of defs) {
      registerRole(d)
    }
  }

  function unregisterRole(roleId: string) {
    roleDefinitions.delete(roleId)
    userRoles.value.delete(roleId)
    recomputeResolved()
    recomputeEffectiveScopes()
  }

  function clearAllRoleDefinitions() {
    roleDefinitions.clear()
    resolvedRoles.value.clear()
    recomputeEffectiveScopes()
  }

  function recomputeResolved() {
    resolvedRoles.value = resolveRoles(roleDefinitions)
  }

  function recomputeEffectiveScopes() {
    const agg = new Set<string>()
    for (const r of userRoles.value) {
      const res = resolvedRoles.value.get(r)
      if (!res) continue
      for (const s of res.effectiveScopes) agg.add(s)
    }
    for (const s of directUserScopes.value) agg.add(s)
    effectiveScopes.value = agg
  }

  function assignRoles(roles: string[], merge = true) {
    if (!merge) {
      userRoles.value = new Set(roles)
    } else {
      for (const r of roles) userRoles.value.add(r)
    }
    recomputeEffectiveScopes()
    persist()
  }

  function removeRole(roleId: string) {
    userRoles.value.delete(roleId)
    recomputeEffectiveScopes()
    persist()
  }

  function clearUserRoles() {
    userRoles.value.clear()
    recomputeEffectiveScopes()
    persist()
  }

  function grantScope(scope: string) {
    directUserScopes.value.add(scope)
    recomputeEffectiveScopes()
    persist()
  }

  function revokeScope(scope: string) {
    directUserScopes.value.delete(scope)
    recomputeEffectiveScopes()
    persist()
  }

  function clearDirectScopes() {
    directUserScopes.value.clear()
    recomputeEffectiveScopes()
    persist()
  }

  function revokeAll() {
    userRoles.value.clear()
    directUserScopes.value.clear()
    recomputeEffectiveScopes()
    persist()
  }

  function requireScope(scope: string) {
    if (!hasScope(scope)) {
      throw new Error(`Requiere scope: ${scope}`)
    }
  }

  function requireAnyScope(scopes: string[]) {
    if (!hasAnyScope(scopes)) {
      throw new Error(`Requiere alguno de los scopes: ${scopes.join(', ')}`)
    }
  }

  function requireAllScopes(scopes: string[]) {
    if (!hasAllScopes(scopes)) {
      throw new Error(`Requiere todos los scopes: ${scopes.join(', ')}`)
    }
  }

  function requireRole(role: string) {
    if (!hasRole(role)) {
      throw new Error(`Requiere rol: ${role}`)
    }
  }

  function requireAnyRole(roles: string[]) {
    if (!hasAnyRole(roles)) {
      throw new Error(`Requiere alguno de los roles: ${roles.join(', ')}`)
    }
  }

  function requireAllRoles(roles: string[]) {
    if (!hasAllRoles(roles)) {
      throw new Error(`Requiere todos los roles: ${roles.join(', ')}`)
    }
  }

  /**
   * Carga remota de permisos del usuario.
   * - Combina roles y scopes directos recibidos con los actuales (por defecto merge).
   * - Permite override total (merge=false) para reemplazar local.
   */
  async function loadRemotePermissions(options?: {
    endpoint?: string
    merge?: boolean
    force?: boolean
    includeRoleDefinitions?: boolean
  }) {
    const { endpoint = DEFAULT_ENDPOINT, merge = true, force = false, includeRoleDefinitions = true } = options || {}

    if (loadInFlight.value) {
      return loadInFlight.value
    }

    if (!force && lastLoadedAt.value && Date.now() - lastLoadedAt.value < LOAD_TTL_MS) {
      return
    }

    status.value = 'loading'
    error.value = null

    const task = (async () => {
      try {
        const resp = await apiGet<LoadPermissionsResponse>(endpoint)
        if (!resp || !Array.isArray(resp.roles) || !Array.isArray(resp.scopes)) {
          throw new Error('Respuesta inválida de permisos')
        }

        if (includeRoleDefinitions && Array.isArray(resp.roleDefinitions)) {
          // Registrar definiciones dinámicas (merge)
          for (const rd of resp.roleDefinitions) {
            registerRole(rd)
          }
        } else {
          // Asegurar que las definiciones existentes se recalculen (por si roles heredados)
          recomputeResolved()
        }

        if (!merge) {
          userRoles.value = new Set(resp.roles)
          directUserScopes.value = new Set(resp.scopes)
        } else {
          for (const r of resp.roles) userRoles.value.add(r)
          for (const s of resp.scopes) directUserScopes.value.add(s)
        }

        recomputeEffectiveScopes()
        lastLoadedAt.value = Date.now()
        status.value = 'ready'
        persist()
      } catch (e: any) {
        status.value = 'error'
        error.value = e?.message || 'Error al cargar permisos'
        // eslint-disable-next-line no-console
        if (import.meta.env.DEV) console.error('[permissions] loadRemotePermissions error:', e)
      } finally {
        loadInFlight.value = null
      }
    })()

    loadInFlight.value = task
    return task
  }

  /**
   * Se puede llamar tras login si el backend NO devuelve roles/scopes en ese momento
   * y preferimos cargar en diferido.
   */
  async function refreshPermissions(force = true) {
    await loadRemotePermissions({ force })
  }

  /**
   * Permite establecer roles & scopes directos (p.ej. a partir de detail.user en evento auth:login).
   */
  function adoptInitialUserAccess(payload: { roles?: string[]; scopes?: string[] }, merge = false) {
    const nextRoles = payload.roles ?? []
    const nextScopes = payload.scopes ?? []
    if (merge) {
      for (const r of nextRoles) userRoles.value.add(r)
      for (const s of nextScopes) directUserScopes.value.add(s)
    } else {
      userRoles.value = new Set(nextRoles)
      directUserScopes.value = new Set(nextScopes)
    }
    recomputeEffectiveScopes()
    persist()
  }

  /* ---------------------------------- Persistencia ------------------------------- */

  function persist() {
    try {
      persistState(Array.from(userRoles.value), Array.from(directUserScopes.value))
    } catch {
      /* ignore */
    }
  }

  function restorePersisted() {
    const saved = loadPersistedState()
    if (!saved) return
    userRoles.value = new Set(saved.roles || [])
    directUserScopes.value = new Set(saved.scopes || [])
    recomputeEffectiveScopes()
  }

  function resetAll() {
    userRoles.value.clear()
    directUserScopes.value.clear()
    effectiveScopes.value.clear()
    status.value = 'idle'
    error.value = null
    persist()
  }

  /* ---------------------------------- Eventos Auth ------------------------------- */

  // Escuchar eventos globales (auth store / axios client)
  if (typeof window !== 'undefined') {
    window.addEventListener('auth:login', (e: Event) => {
      const detail = (e as CustomEvent).detail
      // Opcionalmente el backend podría enviar roles y scopes ya aquí
      if (detail?.user) {
        const roles: string[] = Array.isArray(detail.user.roles) ? detail.user.roles : []
        const scopes: string[] = Array.isArray(detail.user.scopes) ? detail.user.scopes : []
        adoptInitialUserAccess({ roles, scopes }, false)
        status.value = 'ready'
      } else {
        // Carga diferida (si no venían)
        void refreshPermissions(true)
      }
    })

    const logoutHandler = () => {
      resetAll()
    }
    window.addEventListener('auth:logout', logoutHandler)
    window.addEventListener('auth:lost', logoutHandler)
  }

  /* ---------------------------------- Inicialización ----------------------------- */

  // Cargar persistido (roles directos + scopes)
  restorePersisted()
  // Resolver definiciones (en caso ya registradas antes)
  recomputeResolved()
  recomputeEffectiveScopes()

  /* ---------------------------------- API Expuesta -------------------------------- */

  return {
    // State / status
    status,
    error,
    userRoles,
    directUserScopes,
    effectiveScopes,
    roleDefinitions,
    resolvedRoles,
    lastLoadedAt,

    // Computed / getters
    allRoleIds,
    allScopes,
    hasRole,
    hasAnyRole,
    hasAllRoles,
    hasScope,
    hasAnyScope,
    hasAllScopes,

    // Role definition management
    registerRole,
    registerRoles,
    unregisterRole,
    clearAllRoleDefinitions,
    recomputeResolved,

    // User assignment
    assignRoles,
    removeRole,
    clearUserRoles,
    grantScope,
    revokeScope,
    clearDirectScopes,
    revokeAll,
    adoptInitialUserAccess,

    // Permission checks (throwing)
    requireScope,
    requireAnyScope,
    requireAllScopes,
    requireRole,
    requireAnyRole,
    requireAllRoles,

    // Remote loading
    loadRemotePermissions,
    refreshPermissions,

    // Persistence / utils
    persist,
    resetAll,
    recomputeEffectiveScopes,
  }
})

/* -------------------------------------------------------------------------- */
/* Ejemplo de uso (referencia)                                                */
/* -------------------------------------------------------------------------- */
/*
import { usePermissionsStore } from '@/stores/permissions';

const perms = usePermissionsStore();

// Registrar roles base (podrías hacer esto en bootstrap)
perms.registerRoles([
  { id: 'admin', label: 'Administrador', scopes: ['users.read', 'users.write', 'settings.write'] },
  { id: 'auditor', label: 'Auditor', scopes: ['logs.read'] },
  { id: 'manager', label: 'Manager', inherits: ['auditor'], scopes: ['reports.read'] },
]);

// Tras login (si backend devolvió roles y scopes en auth:login, se adoptan solos)
// Sino, puedes forzar:
await perms.refreshPermissions(true);

// Chequear
if (perms.hasScope('users.write')) {
  // ...
}

// Requerir (lanza error si no tiene)
perms.requireAnyScope(['users.write', 'settings.write']);

// Otorgar override local temporal
perms.grantScope('feature.experimental');

// Remover
perms.revokeScope('feature.experimental');
*/
