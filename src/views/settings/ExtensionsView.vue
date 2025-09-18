<template>
  <div class="p-8 pb-24 max-w-6xl space-y-12">
    <!-- Header -->
    <header class="space-y-2">
      <h1 class="text-2xl font-semibold tracking-tight">Extensiones</h1>
      <p class="text-neutral-600 dark:text-neutral-300 text-sm leading-relaxed max-w-3xl">
        Administra extensiones instaladas, permisos y comportamiento general. Esta vista es un
        esqueleto inicial listo para conectarse a un sistema real de gestión (instalación,
        actualización, aislamiento, sandboxing, etc.).
      </p>
    </header>

    <div class="grid xl:grid-cols-[1fr_340px] gap-10 items-start">
      <!-- Columna principal -->
      <section class="space-y-10">
        <!-- Bloque: Estado general -->
        <div class="card-elevated p-6 space-y-6">
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Estado general
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Controles básicos de habilitación y políticas globales.
            </p>
          </div>

          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Permitir extensiones</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Habilita / deshabilita la carga de cualquier extensión instalada.
                </span>
              </div>
              <ToggleSwitch v-model="extensionsEnabled" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Modo desarrollador</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Permite cargar extensiones sin empaquetar y ver detalles de depuración.
                </span>
              </div>
              <ToggleSwitch v-model="devMode" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Permitir actualizaciones automáticas</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Verifica periódicamente nuevas versiones y las aplica en segundo plano.
                </span>
              </div>
              <ToggleSwitch v-model="autoUpdate" />
            </div>
          </div>
        </div>

        <!-- Bloque: Permisos predeterminados -->
        <div class="card-elevated p-6 space-y-6">
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Permisos predeterminados
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Configura el comportamiento inicial al instalar una nueva extensión.
            </p>
          </div>

          <div class="grid sm:grid-cols-3 gap-6">
            <label class="space-y-1">
              <span class="text-sm font-medium">Acceso a sitios</span>
              <select v-model="defaultSiteAccess" class="select h-10">
                <option value="onClick">Al hacer clic</option>
                <option value="specific">Sitios específicos</option>
                <option value="all">Todos los sitios</option>
              </select>
            </label>
            <label class="space-y-1">
              <span class="text-sm font-medium">Notificaciones</span>
              <select v-model="defaultNotifications" class="select h-10">
                <option value="ask">Preguntar</option>
                <option value="allow">Permitir</option>
                <option value="block">Bloquear</option>
              </select>
            </label>
            <label class="space-y-1">
              <span class="text-sm font-medium">Almacenamiento</span>
              <select v-model="defaultStorage" class="select h-10">
                <option value="normal">Normal</option>
                <option value="limited">Limitado</option>
                <option value="isolated">Aislado</option>
              </select>
            </label>
          </div>

          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Permitir scripts en páginas privadas</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Habilita ejecución en páginas internas (requiere recarga de extensión).
                </span>
              </div>
              <ToggleSwitch v-model="allowPrivate" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Permitir acceso al portapapeles</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Ofrece acceso de lectura/escritura al portapapeles (requiere permiso explícito).
                </span>
              </div>
              <ToggleSwitch v-model="clipboardAccess" />
            </div>
          </div>
        </div>

        <!-- Bloque: Lista (mock) extensiones instaladas -->
        <div class="card-elevated p-6 space-y-5">
          <div class="flex items-start justify-between gap-4">
            <div class="space-y-1">
              <h2
                class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300"
              >
                Extensiones instaladas (mock)
              </h2>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                Lista simulada para demostración. Aquí se mostrarían extensiones reales con
                acciones.
              </p>
            </div>
            <button class="btn btn-soft btn-xs" disabled>Buscar nuevas</button>
          </div>
          <ul class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <li
              v-for="ext in installed"
              :key="ext.id"
              class="flex flex-col sm:flex-row sm:items-center gap-3 py-4"
            >
              <div class="flex-1 min-w-0">
                <p class="font-medium text-sm leading-tight flex items-center gap-2">
                  {{ ext.name }}
                  <span
                    v-if="ext.enabled"
                    class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-600 text-white"
                  >
                    ON
                  </span>
                  <span
                    v-else
                    class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-neutral-400 text-white dark:bg-neutral-600"
                  >
                    OFF
                  </span>
                </p>
                <p
                  class="text-[11px] text-neutral-500 dark:text-neutral-400 truncate"
                  :title="ext.description"
                >
                  {{ ext.description }}
                </p>
              </div>
              <div class="flex items-center gap-2">
                <button
                  class="btn btn-ghost btn-xs"
                  @click="toggleEnabled(ext.id)"
                  :aria-label="ext.enabled ? 'Desactivar' : 'Activar'"
                >
                  {{ ext.enabled ? 'Desactivar' : 'Activar' }}
                </button>
                <button class="btn btn-outline btn-xs" disabled>Detalles</button>
                <button class="btn btn-danger btn-xs" @click="removeExtension(ext.id)">
                  Quitar
                </button>
              </div>
            </li>
            <li
              v-if="!installed.length"
              class="py-8 text-sm text-neutral-500 dark:text-neutral-400"
            >
              No hay extensiones instaladas todavía.
            </li>
          </ul>
        </div>
      </section>

      <!-- Columna lateral -->
      <aside class="space-y-8">
        <!-- Resumen -->
        <div class="card-elevated p-6 space-y-5">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Resumen
          </h2>
          <ul class="text-sm space-y-2 text-neutral-600 dark:text-neutral-400">
            <li>
              Extensiones:
              <span class="font-medium">{{ installed.length }}</span>
            </li>
            <li>
              Activas:
              <span class="font-medium">{{ activeCount }}</span>
            </li>
            <li>
              Modo dev:
              <span class="font-medium">{{ devMode ? 'Sí' : 'No' }}</span>
            </li>
            <li>
              Auto-update:
              <span class="font-medium">{{ autoUpdate ? 'Sí' : 'No' }}</span>
            </li>
          </ul>
          <button
            class="btn btn-outline btn-xs w-full"
            :disabled="!hasChanges"
            @click="resetDefaults"
          >
            Restablecer cambios
          </button>
        </div>

        <!-- Placeholder futuro -->
        <div class="card-elevated p-6 space-y-4">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Próximamente
          </h2>
          <p class="text-[12px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Recomendaciones de extensiones confiables, auditoría de permisos y aislamiento de
            contexto reforzado.
          </p>
          <button class="btn btn-soft btn-base w-full" disabled>Explorar catálogo</button>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'

import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'

/* Estado global simulado */
const extensionsEnabled = ref(true)
const devMode = ref(false)
const autoUpdate = ref(true)

const defaultSiteAccess = ref<'onClick' | 'specific' | 'all'>('onClick')
const defaultNotifications = ref<'ask' | 'allow' | 'block'>('ask')
const defaultStorage = ref<'normal' | 'limited' | 'isolated'>('normal')

const allowPrivate = ref(false)
const clipboardAccess = ref(false)

/* Lista mock de extensiones */
interface Ext {
  id: string
  name: string
  description: string
  enabled: boolean
}

const installed = ref<Ext[]>([
  {
    id: 'ext-1',
    name: 'Bloqueador BÁSICO',
    description: 'Bloquea anuncios y rastreadores comunes (mock).',
    enabled: true,
  },
  {
    id: 'ext-2',
    name: 'Traductor Rápido',
    description: 'Traduce páginas automáticamente (mock).',
    enabled: true,
  },
  {
    id: 'ext-3',
    name: 'Capturador de Pantalla',
    description: 'Permite realizar capturas y anotaciones (mock).',
    enabled: false,
  },
])

function toggleEnabled(id: string) {
  const ext = installed.value.find((e) => e.id === id)
  if (ext) ext.enabled = !ext.enabled
}

function removeExtension(id: string) {
  installed.value = installed.value.filter((e) => e.id !== id)
}

/* Snapshot inicial para “Restablecer” */
const initialSnapshot = reactive({
  extensionsEnabled: extensionsEnabled.value,
  devMode: devMode.value,
  autoUpdate: autoUpdate.value,
  defaultSiteAccess: defaultSiteAccess.value,
  defaultNotifications: defaultNotifications.value,
  defaultStorage: defaultStorage.value,
  allowPrivate: allowPrivate.value,
  clipboardAccess: clipboardAccess.value,
})

const hasChanges = computed(() => {
  return (
    extensionsEnabled.value !== initialSnapshot.extensionsEnabled ||
    devMode.value !== initialSnapshot.devMode ||
    autoUpdate.value !== initialSnapshot.autoUpdate ||
    defaultSiteAccess.value !== initialSnapshot.defaultSiteAccess ||
    defaultNotifications.value !== initialSnapshot.defaultNotifications ||
    defaultStorage.value !== initialSnapshot.defaultStorage ||
    allowPrivate.value !== initialSnapshot.allowPrivate ||
    clipboardAccess.value !== initialSnapshot.clipboardAccess
  )
})

function resetDefaults() {
  extensionsEnabled.value = initialSnapshot.extensionsEnabled
  devMode.value = initialSnapshot.devMode
  autoUpdate.value = initialSnapshot.autoUpdate
  defaultSiteAccess.value = initialSnapshot.defaultSiteAccess
  defaultNotifications.value = initialSnapshot.defaultNotifications
  defaultStorage.value = initialSnapshot.defaultStorage
  allowPrivate.value = initialSnapshot.allowPrivate
  clipboardAccess.value = initialSnapshot.clipboardAccess
}

const activeCount = computed(() => installed.value.filter((e) => e.enabled).length)
</script>

<style scoped>
/* Espacio reservado para estilos específicos futuros (p.ej. badges dinámicos). */
</style>
