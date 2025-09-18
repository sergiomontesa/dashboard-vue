/**
 * roleCatalog.ts
 * -----------------------------------------------------------------------------
 * Catálogo centralizado de definiciones de roles de la aplicación.
 *
 * Este archivo NO registra automáticamente los roles en el `permissions` store;
 * expone utilidades para que puedas decidir dónde / cuándo hacerlo (por ejemplo
 * en el bootstrap de la app o en un plugin dedicado).
 *
 * Ventajas de centralizar:
 *  - Single source of truth para herencias y scopes.
 *  - Fácil auditoría y revisión de permisos.
 *  - Posibilidad de generar documentación o tablas a partir de este catálogo.
 *
 * NOTA: Si necesitas roles dinámicos (provenientes de backend),
 *       combínalos con `registerRoles()` después de cargar los remotos.
 *
 * ---------------------------------------------------------------------------
 * Convenciones sugeridas para scopes:
 *  - Recurso + acción:   users.read, users.write, users.delete
 *  - Dominios lógicos:   reports.read, reports.generate
 *  - Feature flags:      feature.experimental, feature.beta
 *  - Administración:     admin.*  (si usas comodines a nivel backend)
 *
 * Importante:
 *  - En frontend normalmente los comodines no se expanden automáticamente,
 *    así que define scopes concretos que se consumen en componentes / guards.
 *
 * ---------------------------------------------------------------------------
 */

import type { RoleDefinition } from '@/stores/permissions'

/**
 * Definiciones estáticas base.
 * Ajusta / añade según tu dominio.
 *
 * Herencia:
 *  - manager hereda de auditor (agrega sus scopes)
 *  - admin hereda de manager (y por transitividad de auditor)
 */
export const ROLE_CATALOG: RoleDefinition[] = [
  {
    id: 'auditor',
    label: 'Auditor',
    scopes: ['logs.read', 'reports.read'],
  },
  {
    id: 'manager',
    label: 'Manager',
    inherits: ['auditor'],
    scopes: ['reports.generate', 'users.read'],
  },
  {
    id: 'admin',
    label: 'Administrador',
    inherits: ['manager'],
    scopes: [
      'users.write',
      'users.delete',
      'settings.read',
      'settings.write',
      'feature.experimental', // Ejemplo de flag interna
    ],
  },
  {
    id: 'support',
    label: 'Soporte',
    scopes: ['users.read', 'tickets.read', 'tickets.reply'],
  },
  {
    id: 'devops',
    label: 'DevOps',
    scopes: ['deployments.read', 'deployments.trigger', 'metrics.read'],
  },
  {
    id: 'readonly',
    label: 'Sólo lectura',
    scopes: ['users.read', 'reports.read', 'metrics.read'],
  },
]

/**
 * Mapa rápido id -> definición (por si necesitas accesos O(1) en runtime).
 */
export const ROLE_CATALOG_MAP: Record<string, RoleDefinition> = ROLE_CATALOG.reduce(
  (acc, def) => {
    acc[def.id] = def
    return acc
  },
  {} as Record<string, RoleDefinition>
)

/**
 * Helper para registrar todas las definiciones en el permissions store.
 * (Úsalo en un punto de arranque, p.ej. main.ts o un plugin).
 *
 * Ejemplo:
 *   import { usePermissionsStore } from '@/stores/permissions';
 *   import { registerRoleCatalog } from '@/permissions/roleCatalog';
 *
 *   const perms = usePermissionsStore();
 *   registerRoleCatalog(perms);
 */
export function registerRoleCatalog(
  permissionsStore: {
    registerRoles: (defs: RoleDefinition[]) => void
  },
  { override = false }: { override?: boolean } = {}
) {
  if (override) {
    // Si se desea reemplazar roles previos exactamente con este catálogo,
    // podrías limpiar definiciones anteriores (requiere exponer otro método en el store).
    // permissionsStore.clearAllRoleDefinitions?.();
  }

  permissionsStore.registerRoles(ROLE_CATALOG)
}

/**
 * Helper opcional para obtener una copia segura (inmutable) del catálogo
 * (útil en tests o renderizado de tablas).
 */
export function getRoleCatalogSnapshot(): ReadonlyArray<Readonly<RoleDefinition>> {
  return ROLE_CATALOG.map((r) =>
    Object.freeze({
      ...r,
      inherits: r.inherits ? [...r.inherits] : undefined,
      scopes: r.scopes ? [...r.scopes] : undefined,
    })
  )
}

/**
 * Validación básica del catálogo (puedes invocarla en modo DEV).
 * Detecta roles duplicados y herencias desconocidas.
 */
export function validateRoleCatalog(): {
  duplicates: string[]
  unknownInheritance: Array<{ role: string; missing: string }>
} {
  const seen = new Set<string>()
  const duplicates: string[] = []
  const unknownInheritance: Array<{ role: string; missing: string }> = []

  for (const def of ROLE_CATALOG) {
    if (seen.has(def.id)) {
      duplicates.push(def.id)
    } else {
      seen.add(def.id)
    }
  }

  const ids = new Set(ROLE_CATALOG.map((r) => r.id))
  for (const def of ROLE_CATALOG) {
    if (def.inherits) {
      for (const parent of def.inherits) {
        if (!ids.has(parent)) {
          unknownInheritance.push({ role: def.id, missing: parent })
        }
      }
    }
  }

  return { duplicates, unknownInheritance }
}

/* Auto-validación en desarrollo (opcional) */
if (import.meta.env.DEV) {
  const issues = validateRoleCatalog()
  if (issues.duplicates.length || issues.unknownInheritance.length) {
    // eslint-disable-next-line no-console
    console.groupCollapsed('[RoleCatalog] Advertencias de validación')
    if (issues.duplicates.length) {
      // eslint-disable-next-line no-console
      console.warn('Roles duplicados:', issues.duplicates)
    }
    if (issues.unknownInheritance.length) {
      // eslint-disable-next-line no-console
      console.warn('Herencias desconocidas:', issues.unknownInheritance)
    }
    // eslint-disable-next-line no-console
    console.groupEnd()
  }
}
