/**
 * directives.ts
 * -----------------------------------------------------------------------------
 * Directivas de permisos para la aplicación:
 *
 *  - v-scan
 *      Controla visibilidad según scopes del usuario.
 *      (Nombre solicitado: "v-scan" → interpretado como "scope can")
 *
 *      Ejemplos:
 *        <button v-scan="'users.write'">Editar usuario</button>
 *        <div v-scan="['reports.read','metrics.read']">Ver reportes</div>
 *        <span v-scan="{ any: ['a','b'] }">Necesita al menos uno</span>
 *        <span v-scan="{ all: ['a','b'] }">Necesita todos</span>
 *        <span v-scan="{ not: ['secret.access'] }">Visible si NO tiene ese scope</span>
 *        <span v-scan="{ any: ['a'], not: ['b'] }">Tiene a y NO b</span>
 *
 *  - v-role
 *      Controla visibilidad según roles del usuario.
 *
 *      Ejemplos:
 *        <div v-role="'admin'">Solo admin</div>
 *        <div v-role="['manager','admin']">Manager o admin</div>
 *        <div v-role="{ all: ['manager','admin'] }">Debe tener ambos</div>
 *        <div v-role="{ not: ['suspended'] }">Visible si NO es suspended</div>
 *
 *  Lógica:
 *    - Por defecto para array simple: ANY (si tiene alguno).
 *    - Objeto soporta: any / all / not combinables.
 *    - Si el valor es falsy (null/undefined/''), no se aplica restricción (se muestra).
 *
 *  Estrategia render:
 *    - Hacemos "soft hide" usando CSS inline (display:none!important) para permitir
 *      re-evaluación posterior sin perder el nodo original.
 *    - Se agrega data-atributo para debugging: data-permission-hidden="scan|role".
 *
 *  Re-evaluación:
 *    - En updated()
 *    - Enmutación del store (suscripción pinia) → vuelve a evaluar.
 *
 *  Limpieza:
 *    - Guardamos un handler de unsubscribe por elemento.
 *
 *  NOTA:
 *    - Estas directivas NO desmontan el componente hijo; sólo ocultan el nodo.
 *      Si necesitas controlar completamente el flujo (no montar), usa guards en router
 *      o componentes wrapper.
 *
 * -----------------------------------------------------------------------------
 */

import type { App, ObjectDirective } from 'vue'
import { unref, isRef } from 'vue'

import { usePermissionsStore } from '@/stores/permissions'

/* -------------------------------------------------------------------------- */
/* Tipos de valor de directiva                                                 */
/* -------------------------------------------------------------------------- */

export interface PermissionCheckObject {
  any?: string[]
  all?: string[]
  not?: string[]
}

type PermissionValue = string | string[] | PermissionCheckObject | undefined | null | false

/* -------------------------------------------------------------------------- */
/* Utilidades comunes                                                          */
/* -------------------------------------------------------------------------- */

interface ElementAugmented extends HTMLElement {
  __perm_unsub__?: () => void
  __perm_kind__?: 'scan' | 'role'
  __perm_last_value__?: unknown
}

// (toArray eliminado: ya no se utiliza tras remover evaluateLogic)

// (evaluateLogic eliminado: función no utilizada)

function hide(el: ElementAugmented) {
  if (el.style.display !== 'none') {
    el.dataset.permissionHidden = el.__perm_kind__ || 'scan'
    el.style.setProperty('display', 'none', 'important')
  }
}

function show(el: ElementAugmented) {
  if (el.style.display === 'none' && el.dataset.permissionHidden) {
    el.style.removeProperty('display')
    delete el.dataset.permissionHidden
  }
}

function isDifferentValue(prev: unknown, next: unknown): boolean {
  return JSON.stringify(prev) !== JSON.stringify(next)
}

/* -------------------------------------------------------------------------- */
/* Evaluadores específicos                                                     */
/* -------------------------------------------------------------------------- */

function evaluateScope(value: PermissionValue, perms: ReturnType<typeof usePermissionsStore>): boolean {
  if (!value) return true
  if (typeof value === 'string') {
    return perms.hasScope(value)
  }
  if (Array.isArray(value)) {
    return value.some((v) => perms.hasScope(v))
  }
  // Objeto complejo
  const anyOk = !value.any || value.any.some((v) => perms.hasScope(v))
  if (!anyOk) return false

  const allOk = !value.all || value.all.every((v) => perms.hasScope(v))
  if (!allOk) return false

  const notOk = value.not && value.not.some((v) => perms.hasScope(v))
  if (notOk) return false

  return true
}

function evaluateRole(value: PermissionValue, perms: ReturnType<typeof usePermissionsStore>): boolean {
  if (!value) return true
  if (typeof value === 'string') {
    return perms.hasRole(value)
  }
  if (Array.isArray(value)) {
    return value.some((v) => perms.hasRole(v))
  }
  const anyOk = !value.any || value.any.some((v) => perms.hasRole(v))
  if (!anyOk) return false

  const allOk = !value.all || value.all.every((v) => perms.hasRole(v))
  if (!allOk) return false

  const notOk = value.not && value.not.some((v) => perms.hasRole(v))
  if (notOk) return false

  return true
}

/* -------------------------------------------------------------------------- */
/* Factory genérica de directivas                                              */
/* -------------------------------------------------------------------------- */

interface FactoryOptions {
  kind: 'scan' | 'role'
  evaluator: (value: PermissionValue, perms: ReturnType<typeof usePermissionsStore>) => boolean
  debugLabel: string
}

function createPermissionDirective(opts: FactoryOptions): ObjectDirective<ElementAugmented, PermissionValue> {
  return {
    mounted(el, binding) {
      el.__perm_kind__ = opts.kind

      const perms = usePermissionsStore()

      const apply = () => {
        const rawVal = binding.value as unknown

        const unwrapped = isRef(rawVal) ? unref(rawVal) : rawVal

        const val = unwrapped as PermissionValue
        const allowed = opts.evaluator(val, perms)

        if (allowed) {
          show(el)
        } else {
          hide(el)
        }
      }

      // Suscripción al store: se re-evalúa ante cualquier mutación

      const unsub = perms.$subscribe(
        () => {
          apply()
        },

        { detached: true }
      )

      el.__perm_unsub__ = () => {
        try {
          unsub()
        } catch {
          /* noop */
        }
      }

      apply()
    },

    updated(el, binding) {
      if (binding.instance && isDifferentValue(el.__perm_last_value__, binding.value)) {
        el.__perm_last_value__ = binding.value
      }

      // Reevaluar siempre (dependencias store pueden haber cambiado)

      const perms = usePermissionsStore()

      const rawVal = binding.value as unknown

      const unwrapped = isRef(rawVal) ? unref(rawVal) : rawVal

      const val = unwrapped as PermissionValue
      const allowed = opts.evaluator(val, perms)

      if (allowed) {
        show(el)
      } else {
        hide(el)
      }
    },

    unmounted(el) {
      if (el.__perm_unsub__) {
        el.__perm_unsub__()
        delete el.__perm_unsub__
      }
    },
  }
}

/* -------------------------------------------------------------------------- */
/* Directivas concretas                                                        */
/* -------------------------------------------------------------------------- */

export const vScan: ObjectDirective<ElementAugmented, PermissionValue> = createPermissionDirective({
  kind: 'scan',

  evaluator: evaluateScope,

  debugLabel: 'v-scan',
})

export const vRole: ObjectDirective<ElementAugmented, PermissionValue> = createPermissionDirective({
  kind: 'role',

  evaluator: evaluateRole,

  debugLabel: 'v-role',
})

/* -------------------------------------------------------------------------- */
/* Plugin de instalación                                                       */
/* -------------------------------------------------------------------------- */

export interface PermissionsDirectivesOptions {
  /**
   * Prefijo para registrar directivas con alias, por ejemplo:
   *  { prefix: 'auth' } → v-auth-scan, v-auth-role además de v-scan y v-role
   */
  prefix?: string
  /**
   * Desactivar registro de los nombres base (v-scan / v-role)
   */
  disableBaseNames?: boolean
}

export function installPermissionsDirectives(app: App, options: PermissionsDirectivesOptions = {}) {
  const { prefix, disableBaseNames } = options

  if (!disableBaseNames) {
    app.directive('scan', vScan)
    app.directive('role', vRole)
  }

  if (prefix) {
    app.directive(`${prefix}-scan`, vScan)
    app.directive(`${prefix}-role`, vRole)
  }

  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.info(
      '[permissions] Directivas registradas:',
      [!disableBaseNames && 'v-scan', !disableBaseNames && 'v-role', prefix && `v-${prefix}-scan`, prefix && `v-${prefix}-role`]
        .filter(Boolean)
        .join(', ')
    )
  }
}

/* Default export como plugin compatible */
export default {
  install: installPermissionsDirectives,
}

/* -------------------------------------------------------------------------- */
/* Documentación rápida (uso)
 *
 * main.ts:
 *   import { installPermissionsDirectives } from '@/permissions/directives';
 *   const app = createApp(App);
 *   installPermissionsDirectives(app, { prefix: 'auth' });
 *
 * Template:
 *   <button v-scan="'users.write'">Editar</button>
 *   <div v-role="['admin','manager']">Admin o Manager</div>
 *   <div v-scan="{ all: ['reports.read','metrics.read'], not: ['suspended'] }">
 *     Ver dashboard
 *   </div>
 *
 * Programáticamente (si quisieras chequear):
 *   const perms = usePermissionsStore();
 *   if (perms.hasScope('users.write')) { ... }
 *
 * -------------------------------------------------------------------------- */
