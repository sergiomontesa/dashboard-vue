<template>
  <div class="p-10 max-w-5xl">
    <!-- Encabezado -->
    <div class="mb-8">
      <h1 class="text-2xl font-semibold tracking-tight mb-2">
        {{ title }}
      </h1>
      <p class="text-neutral-600 dark:text-neutral-300 leading-relaxed">
        Esta sección todavía no tiene una vista implementada en el dashboard. Puedes usar este
        marcador de posición mientras desarrollas la funcionalidad real.
      </p>
      <p class="mt-3 text-sm text-neutral-500 dark:text-neutral-400 space-y-1">
        <span class="block font-medium text-neutral-600 dark:text-neutral-300 mb-1">
          Cómo reemplazarla:
        </span>
        <span class="block">
          1. Crea un componente dentro de
          <code class="font-mono bg-neutral-100 dark:bg-neutral-800 px-1 py-0.5 rounded">
            src/views/
          </code>
        </span>
        <span class="block">
          2. Marca la sección como
          <code class="font-mono bg-neutral-100 dark:bg-neutral-800 px-1 py-0.5 rounded">
            implemented: true
          </code>
          en
          <code class="font-mono bg-neutral-100 dark:bg-neutral-800 px-1 py-0.5 rounded">
            router/index.ts
          </code>
        </span>
        <span class="block">3. Cambia el componente usado en la ruta correspondiente.</span>
      </p>
    </div>

    <!-- Lista de secciones implementadas -->
    <div class="card p-6 space-y-4">
      <h2
        class="text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400"
      >
        Secciones disponibles
      </h2>

      <template v-if="implementedSections.length">
        <ul class="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          <li v-for="s in implementedSections" :key="s.id">
            <button
              type="button"
              class="w-full h-full flex flex-col items-start gap-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-4 py-3 text-left hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 ring-blue-500/50 transition"
              @click="openSection(s.id)"
            >
              <span class="font-medium text-sm">{{ s.label }}</span>
              <span class="text-[11px] text-neutral-500 dark:text-neutral-400">
                {{ s.id === 'profiles' ? 'Vista implementada' : 'Implementada' }}
              </span>
            </button>
          </li>
        </ul>
      </template>
      <p v-else class="text-sm text-neutral-500 dark:text-neutral-400">
        No hay secciones implementadas aún.
      </p>

      <!-- Acciones -->
      <div class="pt-4 border-t border-neutral-200 dark:border-neutral-700 flex flex-wrap gap-3">
        <button
          type="button"
          class="btn btn-outline btn-base"
          :disabled="!implementedSections.length"
          @click="goToFirstImplemented"
        >
          Ir a sección implementada
        </button>
        <button type="button" class="btn btn-soft btn-base" @click="goProfiles">
          Ir a Perfiles
        </button>
      </div>
    </div>

    <!-- Nota final -->
    <div class="mt-10 text-xs text-neutral-500 dark:text-neutral-500 leading-relaxed max-w-prose">
      Consejo: puedes eliminar este componente y reemplazarlo por una vista real cuando lo
      necesites. Mientras tanto actúa como recordatorio visual de lo pendiente.
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * GenericPlaceholderView (SFC)
 * Reemplaza la versión JSX eliminada.
 *
 * Responsabilidades:
 *  - Mostrar nombre / label de la sección actual (si existe).
 *  - Ofrecer navegación hacia secciones ya implementadas.
 *  - Servir como recordatorio y guía para crear la vista definitiva.
 */

import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getSectionById, SETTINGS_SECTIONS, type SettingsSection } from '../index'

const route = useRoute()
const router = useRouter()

/**
 * ID de sección desde meta (inyectado en la definición de rutas).
 */
const sectionId = computed<string | undefined>(() => {
  const meta = route.meta as { sectionId?: string } | undefined
  return meta?.sectionId
})

/**
 * Objeto de sección (si está definida).
 */
const section = computed<SettingsSection | undefined>(() => (sectionId.value ? getSectionById(sectionId.value) : undefined))

/**
 * Lista de secciones implementadas (para navegación rápida).
 */
const implementedSections = computed<SettingsSection[]>(() => SETTINGS_SECTIONS.filter((s) => s.implemented))

/**
 * Título dinámico
 */
const title = computed(() => section.value?.label ?? (sectionId.value ? `Sección: ${sectionId.value}` : 'Sección no reconocida'))

/**
 * Navega a la primera sección implementada (si existe).
 */
function goToFirstImplemented() {
  const first = implementedSections.value[0]
  if (first) {
    router.push({ name: first.routeName })
  }
}

/**
 * Abrir sección por id
 */
function openSection(id: string) {
  const target = getSectionById(id)
  if (target) {
    router.push({ name: target.routeName })
  }
}

/**
 * Navegación directa a Perfiles (caso de uso frecuente).
 */
function goProfiles() {
  router.push('/settings/profiles')
}
</script>

<style scoped>
/* Estilos específicos (mínimos). La mayoría ya se apoya en utilidades globales Tailwind. */
</style>
