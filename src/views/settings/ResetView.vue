<template>
  <div class="p-8 pb-24 max-w-4xl space-y-12">
    <!-- Header -->
    <header class="space-y-2">
      <h1 class="text-2xl font-semibold tracking-tight">Restablecer configuración</h1>
      <p class="text-neutral-600 dark:text-neutral-300 text-sm leading-relaxed max-w-2xl">
        Esta vista permite revertir ajustes a sus valores predeterminados, limpiar datos locales y
        realizar operaciones de recuperación. (Esqueleto inicial sin integración real).
      </p>
    </header>

    <!-- Bloque: Restablecimientos parciales -->
    <section class="card-elevated p-6 space-y-6">
      <div class="space-y-1">
        <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
          Restablecimientos parciales
        </h2>
        <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
          Aplica acciones específicas manteniendo el resto de tu configuración.
        </p>
      </div>

      <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
        <div class="option-row">
          <div class="flex flex-col">
            <span class="font-medium">Reiniciar preferencias visuales</span>
            <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Restablece tema, densidad y opciones de apariencia a valores por defecto.
            </span>
          </div>
          <button
            class="btn btn-outline btn-xs"
            @click="queue('appearance')"
            :disabled="isQueued('appearance')"
          >
            {{ isQueued('appearance') ? 'En cola' : 'Colocar en cola' }}
          </button>
        </div>

        <div class="option-row">
          <div class="flex flex-col">
            <span class="font-medium">Restablecer atajos</span>
            <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Recupera el mapeo original de combinaciones de teclas.
            </span>
          </div>
          <button
            class="btn btn-outline btn-xs"
            @click="queue('shortcuts')"
            :disabled="isQueued('shortcuts')"
          >
            {{ isQueued('shortcuts') ? 'En cola' : 'Colocar en cola' }}
          </button>
        </div>

        <div class="option-row">
          <div class="flex flex-col">
            <span class="font-medium">Restaurar layout de panel</span>
            <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Reordena/colapsa secciones a su distribución inicial.
            </span>
          </div>
          <button
            class="btn btn-outline btn-xs"
            @click="queue('layout')"
            :disabled="isQueued('layout')"
          >
            {{ isQueued('layout') ? 'En cola' : 'Colocar en cola' }}
          </button>
        </div>
      </div>

      <div v-if="queued.length" class="pt-4 space-y-3">
        <p class="text-[12px] text-neutral-500 dark:text-neutral-400">Acciones en cola:</p>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="q in queued"
            :key="q"
            class="inline-flex items-center gap-1 rounded-full bg-neutral-100 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-600 px-2 py-0.5 text-[11px] font-medium"
          >
            {{ labelFor(q) }}
            <button
              class="ml-1 hover:text-red-600 dark:hover:text-red-400"
              aria-label="Quitar de la cola"
              @click="remove(q)"
            >
              ×
            </button>
          </span>
        </div>
        <div class="flex gap-2">
          <button class="btn btn-primary btn-xs" @click="executeQueue" :disabled="executing">
            <span v-if="!executing">Aplicar</span>
            <span v-else class="inline-flex items-center gap-1">
              <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-width="3"
                  class="opacity-25"
                />
                <path
                  stroke="currentColor"
                  stroke-width="3"
                  stroke-linecap="round"
                  d="M12 2a10 10 0 0 1 10 10"
                  class="opacity-75"
                />
              </svg>
              Ejecutando…
            </span>
          </button>
          <button class="btn btn-ghost btn-xs" @click="clearQueue" :disabled="executing">
            Cancelar
          </button>
        </div>
      </div>
    </section>

    <!-- Bloque: Limpieza de datos -->
    <section class="card-elevated p-6 space-y-6">
      <div class="space-y-1">
        <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
          Limpieza de datos
        </h2>
        <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
          Opciones para eliminar almacenamientos locales (simulado).
        </p>
      </div>

      <div class="grid sm:grid-cols-2 gap-6">
        <label class="space-y-1">
          <span class="text-sm font-medium">Rango de tiempo</span>
          <select v-model="timeRange" class="select h-10">
            <option value="1h">Última hora</option>
            <option value="24h">Últimas 24h</option>
            <option value="7d">Últimos 7 días</option>
            <option value="all">Todo</option>
          </select>
        </label>
        <label class="space-y-1">
          <span class="text-sm font-medium">Tipo preferente</span>
          <select v-model="preferredType" class="select h-10">
            <option value="cache">Caché</option>
            <option value="cookies">Cookies</option>
            <option value="storage">Almacenamiento local</option>
            <option value="history">Historial</option>
          </select>
        </label>
      </div>

      <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
        <div class="option-row">
          <span class="font-medium">Borrar caché</span>
          <ToggleSwitch v-model="wipe.cache" />
        </div>
        <div class="option-row">
          <span class="font-medium">Eliminar cookies</span>
          <ToggleSwitch v-model="wipe.cookies" />
        </div>
        <div class="option-row">
          <span class="font-medium">Vaciar localStorage / IndexedDB</span>
          <ToggleSwitch v-model="wipe.storage" />
        </div>
        <div class="option-row">
          <span class="font-medium">Limpiar historial</span>
          <ToggleSwitch v-model="wipe.history" />
        </div>
      </div>

      <div class="flex flex-wrap gap-3 pt-2">
        <button
          class="btn btn-outline btn-base"
          @click="simulateWipe"
          :disabled="wiping || !anyWipeSelected"
        >
          <span v-if="!wiping">Ejecutar limpieza</span>
          <span v-else class="inline-flex items-center gap-2">
            <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="3"
                class="opacity-25"
              />
              <path
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
                d="M12 2a10 10 0 0 1 10 10"
                class="opacity-75"
              />
            </svg>
            Limpiando…
          </span>
        </button>
        <button class="btn btn-ghost btn-base" @click="resetWipe" :disabled="wiping">
          Restablecer
        </button>
      </div>
    </section>

    <!-- Bloque: Zona peligrosa -->
    <section class="card-elevated p-6 space-y-6 border border-red-300/60 dark:border-red-700/60">
      <div class="space-y-1">
        <h2 class="text-sm font-semibold tracking-wide text-red-600 dark:text-red-400">
          Zona peligrosa
        </h2>
        <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
          Acciones destructivas globales (placeholder, requiere confirmaciones reales).
        </p>
      </div>

      <div class="space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center gap-3">
          <div class="flex-1">
            <p class="font-medium text-sm text-neutral-800 dark:text-neutral-100">
              Restablecer todo a fábrica
            </p>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Eliminaría configuraciones personalizadas (no implementado).
            </p>
          </div>
          <button class="btn btn-danger btn-base" @click="confirmFactory" :disabled="dangerBusy">
            {{ dangerBusy ? 'Procesando…' : 'Restablecer' }}
          </button>
        </div>
        <div class="flex flex-col sm:flex-row sm:items-center gap-3">
          <div class="flex-1">
            <p class="font-medium text-sm text-neutral-800 dark:text-neutral-100">
              Borrar todos los datos locales
            </p>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Equivalente a limpiar caché, cookies y almacenamiento (simulado).
            </p>
          </div>
          <button
            class="btn btn-danger btn-base"
            @click="confirmFullDataErase"
            :disabled="dangerBusy"
          >
            {{ dangerBusy ? 'Procesando…' : 'Borrar todo' }}
          </button>
        </div>
      </div>
    </section>

    <!-- Placeholder futuro -->
    <section
      class="border border-dashed rounded-lg p-6 text-sm text-neutral-500 dark:text-neutral-400"
    >
      <p class="leading-relaxed">
        Próximas funciones:
        <strong>exportar paquete de soporte</strong>
        , historial de
        <strong>acciones de restablecimiento</strong>
        , control de
        <strong>rollback</strong>
        y plantillas de configuración.
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'

/* Cola de restablecimientos */
type PartialReset = 'appearance' | 'shortcuts' | 'layout'
const queued = ref<PartialReset[]>([])
const executing = ref(false)

function queue(kind: PartialReset) {
  if (!queued.value.includes(kind)) queued.value.push(kind)
}
function remove(kind: PartialReset) {
  queued.value = queued.value.filter((k) => k !== kind)
}
function clearQueue() {
  queued.value = []
}
function isQueued(kind: PartialReset) {
  return queued.value.includes(kind)
}
function labelFor(kind: PartialReset) {
  switch (kind) {
    case 'appearance':
      return 'Apariencia'
    case 'shortcuts':
      return 'Atajos'
    case 'layout':
      return 'Layout'
  }
}

async function executeQueue() {
  if (!queued.value.length) return
  executing.value = true
  // Simulación de trabajo asíncrono
  await new Promise((r) => setTimeout(r, 1200))
  console.info('[ResetView] Acciones aplicadas:', queued.value)
  queued.value = []
  executing.value = false
}

/* Limpieza de datos */
const timeRange = ref<'1h' | '24h' | '7d' | 'all'>('24h')
const preferredType = ref<'cache' | 'cookies' | 'storage' | 'history'>('cache')

const wipe = reactive({
  cache: true,
  cookies: false,
  storage: false,
  history: false,
})

const wiping = ref(false)
const anyWipeSelected = computed(() => wipe.cache || wipe.cookies || wipe.storage || wipe.history)

function simulateWipe() {
  if (!anyWipeSelected.value) return
  wiping.value = true
  setTimeout(() => {
    console.info('[ResetView] Limpieza ejecutada', {
      timeRange: timeRange.value,
      selected: { ...wipe },
    })
    wiping.value = false
  }, 1000)
}

function resetWipe() {
  wipe.cache = true
  wipe.cookies = false
  wipe.storage = false
  wipe.history = false
  timeRange.value = '24h'
  preferredType.value = 'cache'
}

/* Zona peligrosa (simulada) */
const dangerBusy = ref(false)

function confirmFactory() {
  if (dangerBusy.value) return
  dangerBusy.value = true
  setTimeout(() => {
    console.warn('[ResetView] Restablecimiento a fábrica (simulado)')
    dangerBusy.value = false
  }, 1400)
}

function confirmFullDataErase() {
  if (dangerBusy.value) return
  dangerBusy.value = true
  setTimeout(() => {
    console.warn('[ResetView] Borrado total de datos locales (simulado)')
    dangerBusy.value = false
  }, 1400)
}
</script>

<style scoped>
/* Espacio para estilos específicos adicionales, si se necesitan en el futuro. */
</style>
