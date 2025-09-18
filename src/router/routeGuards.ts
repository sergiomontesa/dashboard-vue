/**
 * routeGuards.ts
 * -----------------------------------------------------------------------------
 * Utilidades para definir rutas protegidas (roles / scopes) de forma
 * declarativa y concisa, reutilizando el esquema de meta soportado
 * por el guard global existente en `router/index.ts`.
 *
 * El guard global ya interpreta (en meta):
 *  - requiredScopes: string[]
 *  - anyScope: string[]
 *  - requiredRoles: string[]
 *  - anyRole: string[]
 *
 * Este módulo proporciona:
 *
 *  1. Tipos enriquecidos para las metas de protección: ProtectedRouteMeta.
 *  2. Helper principal: defineProtectedRoute()
 *        - Crea un RouteRecordRaw con meta unificada y título opcional.
 *  3. Helpers auxiliares para lazy loading y factoría de componentes:
 *        - lazyView()
 *        - protectedLazyView()
 *  4. Normalización defensiva (elimina duplicados y entradas vacías).
 *
 * Ejemplos de uso:
 *
 *  import { defineProtectedRoute, protectedLazyView } from '@/router/routeGuards';
 *
 *  const adminPanelRoute = defineProtectedRoute({
 *    path: '/admin/panel',
 *    name: 'admin-panel',
 *    component: protectedLazyView(() => import('@/views/AdminPanel.vue')),
 *    title: 'Panel Administración',
 *    requiredRoles: ['admin'],
 *    anyScope: ['settings.write', 'users.write']
 *  });
 *
 *  const reportsRoute = defineProtectedRoute({
 *    path: '/reports',
 *    name: 'reports',
 *    component: () => import('@/views/ReportsView.vue'),
 *    title: 'Informes',
 *    requiredScopes: ['reports.read'],
 *  });
 *
 *  // Luego en tu definición de rutas:
 *  const routes = [
 *    ...,
 *    adminPanelRoute,
 *    reportsRoute
 *  ];
 *
 * Meta complementaria:
 *  - Puedes seguir agregando cualquier otra clave al meta (ej. layout, icon).
 *  - El helper no pisa meta existente si se pasa metaExtra.
 *
 * -----------------------------------------------------------------------------
 */

import type { RouteRecordRaw, RouteComponent } from 'vue-router';
import { h } from 'vue';

/* -------------------------------------------------------------------------- */
/* Tipos                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Metadatos de protección reconocidos por el guard global
 * (se suman al resto de meta que desees agregar).
 */
export interface ProtectedRouteMeta {
  /**
   * Scopes que el usuario debe poseer TODOS.
   */
  requiredScopes?: string[];
  /**
   * Scopes de los que debe poseer al menos UNO.
   */
  anyScope?: string[];
  /**
   * Roles que el usuario debe poseer TODOS.
   */
  requiredRoles?: string[];
  /**
   * Roles de los que debe poseer al menos UNO.
   */
  anyRole?: string[];
  /**
   * Título para el <document.title> (el guard actual ya soporta meta.title).
   */
  title?: string;
  /**
   * Descripción opcional (para breadcrumbs / tooltips / auditoría).
   */
  description?: string;
  /**
   * Cualquier otra cosa arbitraria.
   */
  [k: string]: unknown;
}

/**
 * Opciones para defineProtectedRoute().
 */
interface DefineProtectedRouteOptions
  extends Omit<RouteRecordRaw, 'component' | 'meta' | 'children'> {
  /**
   * Componente (sin envolver) o función de carga lazy.
   */
  component: RouteComponent | (() => Promise<unknown>);
  /**
   * Metadatos de permisos y adicionales.
   */
  title?: string;
  description?: string;
  requiredScopes?: string[];
  anyScope?: string[];
  requiredRoles?: string[];
  anyRole?: string[];
  /**
   * Meta adicional opcional (se fusiona, no se sobreescribe).
   */
  metaExtra?: Record<string, unknown>;
  /**
   * Children opcional para sub-rutas.
   */
  children?: RouteRecordRaw[];
}

/* -------------------------------------------------------------------------- */
/* Utilidades internas                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Normaliza arrays: elimina valores vacíos, duplica y garantiza array o undefined.
 */
function normalizeStringArray(value?: string[]): string[] | undefined {
  if (!value || !Array.isArray(value)) return undefined;
  const filtered = value.map((v) => (v ?? '').trim()).filter(Boolean);
  if (!filtered.length) return undefined;
  return Array.from(new Set(filtered));
}

/**
 * Fusiona metadatos de permisos con meta adicional.
 */
function buildProtectedMeta(opts: DefineProtectedRouteOptions): ProtectedRouteMeta {
  const meta: ProtectedRouteMeta = {
    title: opts.title,
    description: opts.description,
    requiredScopes: normalizeStringArray(opts.requiredScopes),
    anyScope: normalizeStringArray(opts.anyScope),
    requiredRoles: normalizeStringArray(opts.requiredRoles),
    anyRole: normalizeStringArray(opts.anyRole),
  };

  // Limpieza: elimina claves undefined para mantener meta limpio
  Object.keys(meta).forEach((k) => {
    if (meta[k as keyof ProtectedRouteMeta] == null) {
      delete meta[k as keyof ProtectedRouteMeta];
    }
  });

  // Fusionar metaExtra (sin pisar permisos si ya existen)
  if (opts.metaExtra) {
    for (const [k, v] of Object.entries(opts.metaExtra)) {
      if (meta[k as keyof ProtectedRouteMeta] === undefined) {
        (meta as Record<string, unknown>)[k] = v;
      }
    }
  }

  return meta;
}

/* -------------------------------------------------------------------------- */
/* Helpers públicos                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Define una ruta protegida con sintaxis concisa.
 * No registra la ruta: simplemente devuelve el objeto (añádelo a tu array de routes).
 */
export function defineProtectedRoute(options: DefineProtectedRouteOptions): RouteRecordRaw {
  if (!options.path) {
    throw new Error('[defineProtectedRoute] "path" es obligatorio');
  }
  if (!options.name) {
    throw new Error('[defineProtectedRoute] "name" es obligatorio para rutas protegidas');
  }
  if (!options.component) {
    throw new Error('[defineProtectedRoute] "component" es obligatorio');
  }

  const {
    component,
    children,
    title,
    description,
    requiredScopes,
    anyScope,
    requiredRoles,
    anyRole,
    metaExtra,
    components,
    ...rest
  } = options;
  const protectedMeta = buildProtectedMeta(options);

  const record: RouteRecordRaw = {
    ...rest,
    component: component as RouteComponent,
    meta: {
      ...protectedMeta,
    },
    children: children || [],
  };

  return record;
}

/**
 * Crea un loader lazy simple que preserva tipado y propaga errores con fallback opcional.
 */
export function lazyView(
  loader: () => Promise<{ default: RouteComponent }>,
  fallback?: RouteComponent,
): () => Promise<RouteComponent> {
  return async () => {
    try {
      const mod = await loader();
      return mod.default;
    } catch (err) {
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.error('[lazyView] Error cargando vista lazy:', err);
      }
      if (fallback) return fallback;
      // Fallback mínimo embebido

      return {
        name: 'LazyLoadError',

        render() {
          // Nota: si 'h' no está importado en el archivo, añade: import { h } from 'vue'
          return h(
            'div',
            { class: 'p-8 text-red-600 text-sm leading-relaxed' },
            'Error cargando la vista. Reintenta más tarde.',
          );
        },
      } as RouteComponent;
    }
  };
}

/**
 * Variante de lazyView pensada para usarse directamente en defineProtectedRoute:
 *
 * defineProtectedRoute({
 *   path: '/secure/demo',
 *   name: 'secure-demo',
 *   component: protectedLazyView(() => import('@/views/SecureDemo.vue')),
 *   requiredScopes: ['demo.access']
 * })
 */
export function protectedLazyView(
  loader: () => Promise<{ default: RouteComponent }>,
  fallback?: RouteComponent,
): RouteComponent {
  // Devolvemos una función que Vue Router entiende como componente async
  return Object.assign(() => lazyView(loader, fallback)(), {
    // Metadato opcional para debugging
    __protected: true,
  });
}

/**
 * Azúcar sintáctico para crear un grupo de rutas protegidas con un prefijo común.
 *
 * @example
 *  const adminRoutes = protectedGroup('/admin', [
 *    defineProtectedRoute({
 *      path: 'panel',
 *      name: 'admin-panel',
 *      component: protectedLazyView(() => import('@/views/AdminPanel.vue')),
 *      requiredRoles: ['admin']
 *    }),
 *    defineProtectedRoute({
 *      path: 'jobs',
 *      name: 'admin-jobs',
 *      component: protectedLazyView(() => import('@/views/Jobs.vue')),
 *      anyScope: ['jobs.read','jobs.manage']
 *    })
 *  ]);
 *
 *  // Resultado:
 *  // [
 *  //   { path: '/admin/panel', ... },
 *  //   { path: '/admin/jobs', ... }
 *  // ]
 */
export function protectedGroup(prefix: string, routes: RouteRecordRaw[]): RouteRecordRaw[] {
  const clean = prefix.replace(/\/+$/, '');
  return routes.map((r) => {
    const path = r.path.startsWith('/') ? r.path : `${clean}/${r.path}`.replace(/\/{2,}/g, '/');
    return { ...r, path };
  });
}

/* -------------------------------------------------------------------------- */
/* Ejemplos adicionales (comentados)                                          */
/* -------------------------------------------------------------------------- */
/*
import { defineProtectedRoute, protectedLazyView } from './routeGuards';

export const auditLogRoute = defineProtectedRoute({
  path: '/audit/logs',
  name: 'audit-logs',
  component: protectedLazyView(() => import('@/views/AuditLogsView.vue')),
  title: 'Registro de auditoría',
  requiredScopes: ['audit.read'],
  metaExtra: {
    icon: 'document-magnifying-glass',
  },
});

export const adminRoutes = protectedGroup('/admin', [
  defineProtectedRoute({
    path: 'users',
    name: 'admin-users',
    component: protectedLazyView(() => import('@/views/AdminUsersView.vue')),
    requiredRoles: ['admin'],
    anyScope: ['users.write', 'settings.write'],
    title: 'Gestión de usuarios',
  }),
  defineProtectedRoute({
    path: 'stats',
    name: 'admin-stats',
    component: protectedLazyView(() => import('@/views/AdminStatsView.vue')),
    requiredRoles: ['admin'],
    requiredScopes: ['metrics.read'],
    title: 'Métricas',
  }),
]);
*/

/* -------------------------------------------------------------------------- */
/* Fin                                                                        */
/* -------------------------------------------------------------------------- */
