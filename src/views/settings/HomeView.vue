<template>
  <div class="p-8 pb-24 max-w-6xl space-y-12">
    <!-- Header -->
    <header class="space-y-2">
      <h1 class="text-2xl font-semibold tracking-tight">
        Página de inicio, inicio y pestaña nueva
      </h1>
      <p class="text-neutral-600 dark:text-neutral-300 text-sm leading-relaxed max-w-3xl">
        Configura el comportamiento al abrir el navegador, la apariencia de la pestaña nueva y
        opciones básicas de la página de inicio. Esta vista es un esqueleto inicial listo para
        ampliarse con integración real y sincronización entre dispositivos.
      </p>
    </header>

    <div class="grid xl:grid-cols-[1fr_340px] gap-10 items-start">
      <!-- Columna principal -->
      <section class="space-y-10">
        <!-- Bloque: Comportamiento al iniciar -->
        <div class="card-elevated p-6 space-y-6">
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Comportamiento al iniciar
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Elige qué mostrar al abrir la aplicación o una nueva ventana.
            </p>
          </div>

          <div class="grid sm:grid-cols-3 gap-5">
            <label class="space-y-1">
              <span class="text-sm font-medium">Al iniciar</span>
              <select v-model="startupMode" class="select h-10">
                <option value="newTab">Mostrar pestaña nueva</option>
                <option value="continueWhereLeft">Continuar donde lo dejé</option>
                <option value="homepage">Ir a página de inicio</option>
              </select>
            </label>

            <label v-if="startupMode === 'homepage'" class="space-y-1 sm:col-span-2">
              <span class="text-sm font-medium">URL página de inicio</span>
              <input
                v-model.trim="homepageUrl"
                type="url"
                placeholder="https://example.com"
                class="input"
                :class="
                  !isHomepageValid && homepageUrl ? 'border-red-500 focus:border-red-500' : ''
                "
                aria-describedby="homepage-hint"
              />
              <p id="homepage-hint" class="text-[11px] text-neutral-500 dark:text-neutral-400">
                Debe comenzar con http:// o https://
              </p>
            </label>
          </div>

          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Restaurar sesión anterior</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Reabre automáticamente las pestañas de la última sesión cerrada.
                </span>
              </div>
              <ToggleSwitch v-model="restorePreviousSession" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Abrir pestañas nuevas en primer plano</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Cambia el foco inmediatamente a las pestañas recién creadas.
                </span>
              </div>
              <ToggleSwitch v-model="openNewTabsForeground" />
            </div>
          </div>
        </div>

        <!-- Bloque: Pestaña nueva -->
        <div class="card-elevated p-6 space-y-6">
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Contenido de la pestaña nueva
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Activa o desactiva elementos para la página de nueva pestaña.
            </p>
          </div>

          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Mostrar barra de favoritos</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Aparece debajo del header principal cuando hay favoritos.
                </span>
              </div>
              <ToggleSwitch v-model="showFavoritesBar" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Mostrar panel de noticias</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Incluye un feed informativo básico (desactivado en modo estricto).
                </span>
              </div>
              <ToggleSwitch v-model="showNewsFeed" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Mostrar accesos rápidos</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Muestra mosaicos de sitios frecuentes o fijados.
                </span>
              </div>
              <ToggleSwitch v-model="showQuickLinks" />
            </div>
          </div>
        </div>

        <!-- Placeholder -->
        <div
          class="border border-dashed rounded-lg p-6 text-sm text-neutral-500 dark:text-neutral-400"
        >
          <p class="leading-relaxed">
            Futuras ampliaciones:
            <strong>recuperación avanzada</strong>
            de sesiones, listas de
            <strong>espacios de trabajo</strong>
            , configuración de
            <strong>páginas iniciales múltiples</strong>
            , y sincronización con la nube.
          </p>
        </div>
      </section>

      <!-- Columna lateral -->
      <aside class="space-y-8">
        <div class="card-elevated p-6 space-y-5">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Resumen rápido
          </h2>
          <ul class="text-sm space-y-2 text-neutral-600 dark:text-neutral-400">
            <li>
              Inicio:
              <span class="font-medium">{{ startupLabel }}</span>
            </li>
            <li v-if="startupMode === 'homepage'">
              Página:
              <span class="font-medium truncate inline-block max-w-[180px] align-bottom">
                {{ homepageUrl || '—' }}
              </span>
            </li>
            <li>
              Favoritos:
              <span class="font-medium">{{ showFavoritesBar ? 'Sí' : 'No' }}</span>
            </li>
            <li>
              Noticias:
              <span class="font-medium">{{ showNewsFeed ? 'Sí' : 'No' }}</span>
            </li>
            <li>
              Accesos rápidos:
              <span class="font-medium">{{ showQuickLinks ? 'Sí' : 'No' }}</span>
            </li>
          </ul>
          <button
            class="btn btn-outline btn-xs w-full"
            :disabled="!hasChanges"
            @click="resetToDefaults"
          >
            Restablecer ajustes
          </button>
        </div>

        <div class="card-elevated p-6 space-y-4">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Acciones (placeholder)
          </h2>
          <button class="btn btn-soft btn-base w-full" disabled>Importar configuración</button>
          <button class="btn btn-ghost btn-base w-full" disabled>Exportar configuración</button>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'

type StartupMode = 'newTab' | 'continueWhereLeft' | 'homepage'

const startupMode = ref<StartupMode>('newTab')
const homepageUrl = ref('')
const restorePreviousSession = ref(false)
const openNewTabsForeground = ref(true)

const showFavoritesBar = ref(true)
const showNewsFeed = ref(false)
const showQuickLinks = ref(true)

const initialSnapshot = reactive({
  startupMode: startupMode.value,
  homepageUrl: homepageUrl.value,
  restorePreviousSession: restorePreviousSession.value,
  openNewTabsForeground: openNewTabsForeground.value,
  showFavoritesBar: showFavoritesBar.value,
  showNewsFeed: showNewsFeed.value,
  showQuickLinks: showQuickLinks.value,
})

const isHomepageValid = computed(() => {
  if (startupMode.value !== 'homepage') return true
  if (!homepageUrl.value) return true
  return /^https?:\/\/.+/i.test(homepageUrl.value)
})

const hasChanges = computed(() => {
  return (
    startupMode.value !== initialSnapshot.startupMode ||
    homepageUrl.value !== initialSnapshot.homepageUrl ||
    restorePreviousSession.value !== initialSnapshot.restorePreviousSession ||
    openNewTabsForeground.value !== initialSnapshot.openNewTabsForeground ||
    showFavoritesBar.value !== initialSnapshot.showFavoritesBar ||
    showNewsFeed.value !== initialSnapshot.showNewsFeed ||
    showQuickLinks.value !== initialSnapshot.showQuickLinks
  )
})

const startupLabel = computed(() => {
  switch (startupMode.value) {
    case 'newTab':
      return 'Pestaña nueva'
    case 'continueWhereLeft':
      return 'Continuar sesión'
    case 'homepage':
      return 'Página de inicio'
  }
})

function resetToDefaults() {
  startupMode.value = initialSnapshot.startupMode
  homepageUrl.value = initialSnapshot.homepageUrl
  restorePreviousSession.value = initialSnapshot.restorePreviousSession
  openNewTabsForeground.value = initialSnapshot.openNewTabsForeground
  showFavoritesBar.value = initialSnapshot.showFavoritesBar
  showNewsFeed.value = initialSnapshot.showNewsFeed
  showQuickLinks.value = initialSnapshot.showQuickLinks
}
</script>

<style scoped>
/* Espacio para ajustes específicos adicionales si se necesitan en el futuro. */
</style>
