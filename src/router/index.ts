import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
  type RouteLocationNormalized,
} from 'vue-router';
import { h } from 'vue';

// Eliminados imports directos de vistas de idiomas; ahora se usan lazy imports en LANGUAGE_CHILD_ROUTES.

import { usePermissionsStore } from '@/stores/permissions';

import { useAuthStore } from '@/stores/auth';
import { defineProtectedRoute, protectedLazyView } from './routeGuards';
import { config } from '@/config/env';

/**
 * Definición de cada sección de configuración.
 */
export interface SettingsSection {
  id: string;
  label: string;
  description?: string;
  routeName: string;
  path: string;
  icon?: string;
  implemented?: boolean;
}

/**
 * Lista ordenada de secciones (sidebar + rutas).
 */
export const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    id: 'profiles',
    label: 'Perfiles',
    routeName: 'settings-profiles',
    path: '/settings/profiles',
    implemented: true,
  },
  {
    id: 'passwords',
    label: 'Contraseñas y autocompletar',
    routeName: 'settings-passwords',
    path: '/settings/passwords',
    implemented: true,
  },
  {
    id: 'privacy',
    label: 'Privacidad, búsqueda y servicios',
    routeName: 'settings-privacy',
    path: '/settings/privacy',
  },

  {
    id: 'home',
    label: 'Página de inicio, inicio y pestaña nueva',
    routeName: 'settings-home',
    path: '/settings/home',
  },
  {
    id: 'languages',
    label: 'Idiomas',
    routeName: 'settings-languages',
    path: '/settings/languages',
  },
  {
    id: 'downloads',
    label: 'Descargas',
    routeName: 'settings-downloads',
    path: '/settings/downloads',
  },
  {
    id: 'extensions',
    label: 'Extensiones',
    routeName: 'settings-extensions',
    path: '/settings/extensions',
  },
  {
    id: 'system',
    label: 'Sistema y rendimiento',
    routeName: 'settings-system',
    path: '/settings/system',
  },
  {
    id: 'reset',
    label: 'Restablecer configuración',
    routeName: 'settings-reset',
    path: '/settings/reset',
  },
  {
    id: 'ai',
    label: 'Innovaciones de la inteligencia artificial',
    routeName: 'settings-ai',
    path: '/settings/ai',
  },
  {
    id: 'about',
    label: 'Acerca de',
    routeName: 'settings-about',
    path: '/settings/about',
  },
];

/**
 * Mapa rápido id -> sección.
 */
const SECTION_MAP: Record<string, SettingsSection> = SETTINGS_SECTIONS.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<string, SettingsSection>,
);

/**
 * Helper de acceso O(1) a una sección por id.
 */
export function getSectionById(id: string): SettingsSection | undefined {
  return SECTION_MAP[id];
}

/**
 * Vista placeholder genérica (lazy) para secciones no implementadas aún.
 * Usa la versión SFC (GenericPlaceholderView.vue).
 */
const GenericPlaceholderView = () =>
  import('./lazy/GenericPlaceholderView.vue').catch(() => {
    // Fallback embebido mínimo si falla el import dinámico.
    return {
      default: {
        name: 'GenericPlaceholderFallback',

        // Reemplazado template (runtime) por función render para evitar necesidad de compilador
        render() {
          // Importa 'h' desde 'vue' si no está ya importado en el archivo:
          // import { h } from 'vue'
          return h('div', { class: 'p-10 max-w-3xl' }, [
            h('h1', { class: 'text-2xl font-semibold mb-4' }, 'Sección no disponible'),
            h(
              'p',
              { class: 'text-neutral-600 text-sm leading-relaxed' },
              'Esta sección todavía no tiene una vista implementada.',
            ),
          ]);
        },
      },
    };
  });

function buildSectionRoutes(): RouteRecordRaw[] {
  // Mapa de componentes (lazy) para cada sección implementada.
  // Las que no estén en el mapa caen en GenericPlaceholderView.
  const SECTION_COMPONENTS: Record<string, any> = {
    profiles: () => import('@/components/ProfilesSettings.vue'),
    passwords: () => import('@/views/settings/PasswordsView.vue'),
    privacy: () => import('@/views/settings/PrivacyView.vue'),

    home: () => import('@/views/settings/HomeView.vue'),
    downloads: () => import('@/views/settings/DownloadsView.vue'),
    extensions: () => import('@/views/settings/ExtensionsView.vue'),
    system: () => import('@/views/settings/SystemView.vue'),
    reset: () => import('@/views/settings/ResetView.vue'),
    ai: () => import('@/views/settings/AiView.vue'),
    about: () => import('@/views/settings/AboutView.vue'),
  };

  return SETTINGS_SECTIONS.map<RouteRecordRaw>((section) => {
    const { label, id, routeName, path } = section;
    const component = SECTION_COMPONENTS[id] || GenericPlaceholderView;
    return {
      path,
      name: routeName,
      component,
      meta: {
        sectionId: id,
        title: label,
      },
    };
  });
}

/**
 * Ejemplo de ruta protegida usando el helper defineProtectedRoute.

 * (Demo) Requiere rol admin y alguno de los scopes indicados.
 */
const demoProtectedRoute = defineProtectedRoute({
  path: '/secure/placeholder',
  name: 'secure-placeholder',
  component: protectedLazyView(() => import('./lazy/GenericPlaceholderView.vue')),
  title: 'Área Segura (Demo)',
  requiredRoles: ['admin'],
  anyScope: ['settings.write'],
  metaExtra: { icon: 'lock-closed' },
});

const LANGUAGE_CHILD_ROUTES: RouteRecordRaw[] = [
  {
    path: '/settings/languages/preferred',

    name: 'settings-languages-preferred',

    component: () => import('@/views/settings/languages/PreferredLanguagesView.vue'),

    meta: { sectionId: 'languages', title: 'Idiomas preferidos', languageChild: 'preferred' },
  },

  {
    path: '/settings/languages/spellcheck',

    name: 'settings-languages-spellcheck',

    component: () => import('@/views/settings/languages/SpellcheckSettingsView.vue'),

    meta: { sectionId: 'languages', title: 'Corrección ortográfica', languageChild: 'spellcheck' },
  },

  {
    path: '/settings/languages/translation',

    name: 'settings-languages-translation',

    component: () => import('@/views/settings/languages/TranslationSettingsView.vue'),

    meta: { sectionId: 'languages', title: 'Traducción automática', languageChild: 'translation' },
  },

  {
    path: '/settings/languages/region',

    name: 'settings-languages-region',

    component: () => import('@/views/settings/languages/RegionalFormatView.vue'),

    meta: { sectionId: 'languages', title: 'Formato regional', languageChild: 'region' },
  },

  {
    path: '/settings/languages',
    redirect: { name: 'settings-languages-preferred' },
    meta: { sectionId: 'languages', title: 'Idiomas' },
  },
];

const routes: RouteRecordRaw[] = [
  {
    path: '/',

    redirect: '/settings',
  },

  {
    path: '/settings',

    redirect: { name: 'settings-profiles' },

    meta: { title: 'Configuración' },
  },

  ...buildSectionRoutes(),
  ...LANGUAGE_CHILD_ROUTES,

  demoProtectedRoute,
  {
    path: '/forbidden',
    name: 'forbidden',
    component: () => import('./lazy/ForbiddenView.vue'),
    meta: { title: 'Acceso denegado' },
  },
  {
    // Fallback 404 -> redirige a sección principal

    path: '/:pathMatch(.*)*',

    redirect: '/settings/profiles',
  },
];

export const router = createRouter({
  history: createWebHistory(config.baseUrl),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});

/**

 * Guards de autorización basados en scopes / roles.
 *
 * Meta soportada por ruta (opcional):
 *  - requiredScopes: string[] (tiene que poseer TODOS)
 *  - anyScope: string[]       (tiene que poseer ALGUNO)
 *  - requiredRoles: string[]  (tiene que poseer TODOS los roles)
 *  - anyRole: string[]        (tiene que poseer ALGUNO de los roles)
 *
 * Ejemplo de definición en una ruta:
 *  {
 *    path: '/admin/panel',
 *    name: 'admin-panel',
 *    component: () => import('@/views/AdminPanel.vue'),
 *    meta: {
 *      title: 'Admin',
 *      requiredRoles: ['admin'],
 *      anyScope: ['settings.write', 'users.write']
 *    }
 *  }
 *
 * Estrategia:
 *  - Si la ruta exige permisos y el usuario NO está autenticado -> redirige a settings-profiles (placeholder).
 *  - Si no cumple los requisitos -> redirige a settings-profiles.
 *  - Ajusta la constante FALLBACK_ROUTE si añades pantalla de login propia.
 */
const FALLBACK_ROUTE = { name: 'settings-profiles' };

router.beforeEach((to, _from, next) => {
  try {
    const meta = (to.meta || {}) as Record<string, unknown>;
    const requiredScopes = meta.requiredScopes as string[] | undefined;
    const anyScope = meta.anyScope as string[] | undefined;
    const requiredRoles = meta.requiredRoles as string[] | undefined;
    const anyRole = meta.anyRole as string[] | undefined;

    // Si no hay requisitos, continuar
    if (!requiredScopes && !anyScope && !requiredRoles && !anyRole) {
      return next();
    }

    const auth = useAuthStore();
    const perms = usePermissionsStore();

    // Requiere autenticación implícita si hay restricciones
    if (!auth.isAuthenticated) {
      return next(FALLBACK_ROUTE);
    }

    // Scopes (todos)
    if (requiredScopes && !requiredScopes.every((s) => perms.hasScope(s))) {
      return next(FALLBACK_ROUTE);
    }
    // Scopes (alguno)
    if (anyScope && !anyScope.some((s) => perms.hasScope(s))) {
      return next(FALLBACK_ROUTE);
    }
    // Roles (todos)
    if (requiredRoles && !requiredRoles.every((r) => perms.hasRole(r))) {
      return next(FALLBACK_ROUTE);
    }
    // Roles (alguno)
    if (anyRole && !anyRole.some((r) => perms.hasRole(r))) {
      return next(FALLBACK_ROUTE);
    }

    return next();
  } catch (err) {
    if (config.isDev) {
      // eslint-disable-next-line no-console
      console.error('[router][auth-guard] Error evaluando permisos:', err);
    }
    return next(FALLBACK_ROUTE);
  }
});

/**
 * Actualiza el título del documento tras cada navegación.
 */
router.afterEach((to: RouteLocationNormalized) => {
  const baseTitle = 'Configuración';
  const sectionTitle = (to.meta && (to.meta as { title?: string }).title) || '';
  document.title = sectionTitle ? `${sectionTitle} • ${baseTitle}` : baseTitle;
});

export default router;
