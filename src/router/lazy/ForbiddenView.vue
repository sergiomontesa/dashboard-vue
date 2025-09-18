<template>
  <div class="p-10 max-w-4xl mx-auto">
    <div class="flex items-center gap-4 mb-8">
      <div
        class="w-14 h-14 rounded-full flex items-center justify-center bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-300 shadow-sm"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-8 h-8"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.75"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 7v6" stroke-linecap="round" />
          <circle cx="12" cy="16.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      </div>
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">403 - Acceso denegado</h1>
        <p class="text-neutral-600 dark:text-neutral-400">
          No tienes permisos suficientes para ver esta sección.
        </p>
      </div>
    </div>

    <div class="card-elevated p-6 space-y-6">
      <section class="space-y-2">
        <h2
          class="text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400"
        >
          Detalle
        </h2>
        <p class="text-neutral-700 dark:text-neutral-300 leading-relaxed">
          Esta ruta requiere permisos o roles específicos que tu cuenta no posee. Si crees que esto
          es un error, contacta con un administrador o revisa tu configuración de acceso.
        </p>
        <ul class="text-sm text-neutral-600 dark:text-neutral-400 list-disc pl-5 space-y-1">
          <li v-if="requiredScopes?.length">
            Scopes requeridos:
            <code class="px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800">
              {{ requiredScopes.join(', ') }}
            </code>
          </li>
          <li v-if="anyScope?.length">
            Se necesita al menos uno de los scopes:
            <code class="px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800">
              {{ anyScope.join(', ') }}
            </code>
          </li>
          <li v-if="requiredRoles?.length">
            Roles requeridos:
            <code class="px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800">
              {{ requiredRoles.join(', ') }}
            </code>
          </li>
          <li v-if="anyRole?.length">
            Se necesita al menos uno de los roles:
            <code class="px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800">
              {{ anyRole.join(', ') }}
            </code>
          </li>
          <li v-if="!hasAnyMetaInfo">
            La ruta no expone información específica de requisitos. Es posible que haya un guard
            personalizado.
          </li>
        </ul>
      </section>

      <section class="space-y-3">
        <h2
          class="text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400"
        >
          Acciones sugeridas
        </h2>
        <ol class="list-decimal pl-5 text-sm text-neutral-700 dark:text-neutral-300 space-y-1">
          <li>Verifica que has iniciado sesión correctamente.</li>
          <li>Comprueba si tu usuario posee los roles o scopes esperados.</li>
          <li>Contacta con el equipo administrador si necesitas elevar permisos.</li>
        </ol>
      </section>

      <div class="flex flex-wrap gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-700">
        <button type="button" class="btn btn-outline btn-base" @click="goBack">Volver</button>
        <button type="button" class="btn btn-soft btn-base" @click="goHome">Ir a inicio</button>
        <button
          v-if="canRetryProfile"
          type="button"
          class="btn btn-primary btn-base"
          @click="retryLoad"
        >
          Reintentar carga de perfil
        </button>
      </div>

      <transition name="fade">
        <p v-if="retryMessage" class="text-xs text-neutral-500 dark:text-neutral-400 italic">
          {{ retryMessage }}
        </p>
      </transition>
    </div>

    <div class="mt-10 text-xs text-neutral-500 dark:text-neutral-500 leading-relaxed max-w-prose">
      Código de referencia:
      <code class="px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800">FORBIDDEN_VIEW</code>
      . Si reportas este problema, incluye los scopes/roles esperados.
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * ForbiddenView.vue
 * ---------------------------------------------------------------------------
 * Vista 403 genérica. Muestra motivos y requisitos de permisos si vienen
 * embebidos en meta (opcional).
 *
 * Integración recomendada en router:
 *   {
 *     path: '/forbidden',
 *     name: 'forbidden',
 *     component: () => import('@/router/lazy/ForbiddenView.vue'),
 *     meta: { title: 'Acceso denegado' }
 *   }
 *
 * Guard de fallback (en router.beforeEach) puede redirigir aquí:
 *   next({ name: 'forbidden', query: { from: to.fullPath } })
 *
 * Esta vista intenta:
 *  - Mostrar al usuario qué le falta (roles / scopes).
 *  - Ofrecer reintento de refresco de perfil si procede.
 */

import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserStore } from '@/stores/user';
import { usePermissionsStore } from '@/stores/permissions';
import { useAuthStore } from '@/stores/auth';
import { config } from '@/config/env';

const route = useRoute();
const router = useRouter();

const userStore = useUserStore();
const perms = usePermissionsStore();
const auth = useAuthStore();

const requiredScopes = computed<string[] | undefined>(
  () => route.meta.requiredScopes as string[] | undefined,
);
const anyScope = computed<string[] | undefined>(() => route.meta.anyScope as string[] | undefined);
const requiredRoles = computed<string[] | undefined>(
  () => route.meta.requiredRoles as string[] | undefined,
);
const anyRole = computed<string[] | undefined>(() => route.meta.anyRole as string[] | undefined);

const hasAnyMetaInfo = computed(
  () =>
    (requiredScopes.value && requiredScopes.value.length > 0) ||
    (anyScope.value && anyScope.value.length > 0) ||
    (requiredRoles.value && requiredRoles.value.length > 0) ||
    (anyRole.value && anyRole.value.length > 0),
);

const retryMessage = ref('');
const canRetryProfile = computed(() => auth.isAuthenticated && !userStore.hasProfile);

async function retryLoad() {
  retryMessage.value = 'Reintentando carga de perfil...';
  try {
    await userStore.refreshProfile(true);
    if (userStore.hasProfile) {
      retryMessage.value = 'Perfil cargado correctamente. Vuelve a intentar la acción anterior.';
    } else {
      retryMessage.value = 'No fue posible obtener el perfil.';
    }
  } catch (e: any) {
    retryMessage.value = 'Error reintentando la carga (' + (e?.message || 'desconocido') + ')';
  } finally {
    setTimeout(() => {
      retryMessage.value = '';
    }, 4500);
  }
}

function goBack() {
  if (window.history.length > 1) {
    window.history.back();
  } else {
    goHome();
  }
}

function goHome() {
  router.push({ name: 'settings-profiles' });
}

/**
 * Debug opcional (en modo dev) — muestra en consola el estado de permisos reales.
 */
if (config.isDev) {
  // eslint-disable-next-line no-console
  console.groupCollapsed('[ForbiddenView] Debug info');
  // eslint-disable-next-line no-console
  console.info('User profile loaded?', userStore.hasProfile);
  // eslint-disable-next-line no-console
  console.info('Roles usuario:', Array.from(perms.userRoles || []));
  // eslint-disable-next-line no-console
  console.info('Scopes efectivos:', Array.from(perms.effectiveScopes || []));
  // eslint-disable-next-line no-console
  console.groupEnd();
}
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 160ms ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
