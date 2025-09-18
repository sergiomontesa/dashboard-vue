<template>
  <div class="p-8 pb-24 max-w-6xl space-y-12">
    <!-- Header -->
    <header class="space-y-2">
      <h1 class="text-2xl font-semibold tracking-tight">Sistema y rendimiento</h1>
      <p class="text-neutral-600 dark:text-neutral-300 text-sm leading-relaxed max-w-3xl">
        Ajustes de uso de recursos, aceleración, telemetría y características internas. Esta vista
        es un esqueleto inicial listo para conectarse a métricas reales, perfiles de rendimiento y
        diagnósticos avanzados.
      </p>
    </header>

    <div class="grid xl:grid-cols-[1fr_340px] gap-10 items-start">
      <!-- Columna principal -->
      <section class="space-y-10">
        <!-- Bloque: Rendimiento -->
        <div class="card-elevated p-6 space-y-6">
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Rendimiento
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Preferencias clave que influyen en el consumo de CPU / GPU y memoria.
            </p>
          </div>

          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Aceleración por hardware</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Usa la GPU para tareas de renderizado cuando esté disponible.
                </span>
              </div>
              <ToggleSwitch v-model="hardwareAcceleration" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Rasterización por GPU</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Transfiere parte del renderizado de contenido a la GPU (experimental).
                </span>
              </div>
              <ToggleSwitch v-model="gpuRaster" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Desplazamiento suave</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Mejora la fluidez del scroll (puede aumentar uso de GPU en equipos antiguos).
                </span>
              </div>
              <ToggleSwitch v-model="smoothScrolling" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Modo ahorro de batería</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Reduce la tasa de frames y desactiva animaciones no esenciales.
                </span>
              </div>
              <ToggleSwitch v-model="batterySaver" />
            </div>
          </div>
        </div>

        <!-- Bloque: Integridad / Actualizaciones -->
        <div class="card-elevated p-6 space-y-6">
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Integridad y actualizaciones
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Parámetros internos relacionados con estabilidad, diagnósticos y versiones.
            </p>
          </div>

          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Enviar informes de fallos</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Ayuda a mejorar la estabilidad (sin datos personales; placeholder).
                </span>
              </div>
              <ToggleSwitch v-model="crashReports" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Telemetría básica</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Envía métricas agregadas de rendimiento (mock).
                </span>
              </div>
              <ToggleSwitch v-model="telemetry" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Actualizaciones automáticas del motor</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Descarga e instala versiones del motor en segundo plano.
                </span>
              </div>
              <ToggleSwitch v-model="engineAutoUpdate" />
            </div>
          </div>

          <div class="grid sm:grid-cols-3 gap-6 pt-4">
            <label class="space-y-1">
              <span class="text-sm font-medium">Canal</span>
              <select v-model="updateChannel" class="select h-10">
                <option value="stable">Stable</option>
                <option value="beta">Beta</option>
                <option value="dev">Dev</option>
              </select>
            </label>
            <div class="space-y-1">
              <span class="text-sm font-medium">Versión instalada</span>
              <div
                class="text-sm font-mono px-3 py-2 rounded-md bg-neutral-100 dark:bg-neutral-800"
              >
                {{ currentVersion }}
              </div>
            </div>
            <div class="space-y-1">
              <span class="text-sm font-medium">Última comprobación</span>
              <div class="text-sm px-3 py-2 rounded-md bg-neutral-50 dark:bg-neutral-800/60">
                {{ lastCheckedRelative }}
              </div>
            </div>
          </div>

          <div class="flex flex-wrap gap-3 pt-2">
            <button class="btn btn-outline btn-base" @click="manualCheck" :disabled="checking">
              <span v-if="!checking">Buscar actualizaciones</span>
              <span v-else class="inline-flex items-center gap-2">
                <svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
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
                Comprobando…
              </span>
            </button>
            <button class="btn btn-ghost btn-base" @click="clearCaches">Limpiar cachés</button>
          </div>
        </div>

        <!-- Bloque: Información de hardware (mock simple) -->
        <div class="card-elevated p-6 space-y-5">
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Hardware (mock)
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Datos simulados representando capacidades básicas del host.
            </p>
          </div>
          <ul class="text-sm space-y-2">
            <li class="flex justify-between">
              <span class="text-neutral-500 dark:text-neutral-400">Cores lógicos</span>
              <span class="font-medium">{{ hardware.cores }}</span>
            </li>
            <li class="flex justify-between">
              <span class="text-neutral-500 dark:text-neutral-400">RAM (GB)</span>
              <span class="font-medium">{{ hardware.ramGB }}</span>
            </li>
            <li class="flex justify-between">
              <span class="text-neutral-500 dark:text-neutral-400">GPU</span>
              <span class="font-medium truncate max-w-[200px]" :title="hardware.gpu">
                {{ hardware.gpu }}
              </span>
            </li>
            <li class="flex justify-between">
              <span class="text-neutral-500 dark:text-neutral-400">Soporte WebGL</span>
              <span class="font-medium">{{ hardware.webgl ? 'Sí' : 'No' }}</span>
            </li>
          </ul>
        </div>

        <!-- Placeholder -->
        <div
          class="border border-dashed rounded-lg p-6 text-sm text-neutral-500 dark:text-neutral-400"
        >
          <p class="leading-relaxed">
            Próximas funciones candidatas:
            <strong>perfilador de renderizado</strong>
            , panel de
            <strong>procesos</strong>
            , límites de
            <strong>memoria por pestaña</strong>
            ,
            <strong>gestión avanzada de hilos</strong>
            y monitor de
            <strong>consumo energético</strong>
            .
          </p>
        </div>
      </section>

      <!-- Columna lateral -->
      <aside class="space-y-8">
        <!-- Resumen rápido -->
        <div class="card-elevated p-6 space-y-5">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Resumen
          </h2>
          <ul class="text-sm space-y-2 text-neutral-600 dark:text-neutral-400">
            <li>
              Aceleración HW:
              <span class="font-medium">{{ hardwareAcceleration ? 'Sí' : 'No' }}</span>
            </li>
            <li>
              Raster GPU:
              <span class="font-medium">{{ gpuRaster ? 'Sí' : 'No' }}</span>
            </li>
            <li>
              Scroll suave:
              <span class="font-medium">{{ smoothScrolling ? 'Sí' : 'No' }}</span>
            </li>
            <li>
              Ahorro batería:
              <span class="font-medium">{{ batterySaver ? 'Sí' : 'No' }}</span>
            </li>
            <li>
              Telemetría:
              <span class="font-medium">{{ telemetry ? 'Activa' : 'Inactiva' }}</span>
            </li>
            <li>
              Canal:
              <span class="font-medium capitalize">{{ updateChannel }}</span>
            </li>
          </ul>
          <button class="btn btn-outline btn-xs w-full" :disabled="!hasChanges" @click="resetAll">
            Restablecer cambios
          </button>
        </div>

        <!-- Mini métricas (mock) -->
        <div class="card-elevated p-6 space-y-4">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Métricas (mock)
          </h2>
          <ul class="text-[13px] space-y-1 text-neutral-600 dark:text-neutral-400">
            <li>CPU uso simulado: {{ perf.cpuLoad }}%</li>
            <li>Memoria usada aprox: {{ perf.memUsed }} MB</li>
            <li>Procesos simulados: {{ perf.processes }}</li>
          </ul>
          <button class="btn btn-ghost btn-xs w-full" @click="refreshPerf">
            Actualizar métricas
          </button>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'

/* Toggles principales */
const hardwareAcceleration = ref(true)
const gpuRaster = ref(false)
const smoothScrolling = ref(true)
const batterySaver = ref(false)

const crashReports = ref(true)
const telemetry = ref(false)
const engineAutoUpdate = ref(true)
const updateChannel = ref<'stable' | 'beta' | 'dev'>('stable')

const currentVersion = ref('1.0.0')
const lastChecked = ref<Date | null>(new Date())
const checking = ref(false)

/* Datos simulados de hardware */
const hardware = reactive({
  cores: 8,
  ramGB: 16,
  gpu: 'Mocked GPU Adapter XYZ',
  webgl: true,
})

/* Métricas simuladas */
const perf = reactive({
  cpuLoad: 12,
  memUsed: 512,
  processes: 14,
})

/* Snapshot inicial para detectar cambios */
const initialSnapshot = Object.freeze({
  hardwareAcceleration: hardwareAcceleration.value,
  gpuRaster: gpuRaster.value,
  smoothScrolling: smoothScrolling.value,
  batterySaver: batterySaver.value,
  crashReports: crashReports.value,
  telemetry: telemetry.value,
  engineAutoUpdate: engineAutoUpdate.value,
  updateChannel: updateChannel.value,
})

/* Derivados */
const hasChanges = computed(() => {
  return (
    hardwareAcceleration.value !== initialSnapshot.hardwareAcceleration ||
    gpuRaster.value !== initialSnapshot.gpuRaster ||
    smoothScrolling.value !== initialSnapshot.smoothScrolling ||
    batterySaver.value !== initialSnapshot.batterySaver ||
    crashReports.value !== initialSnapshot.crashReports ||
    telemetry.value !== initialSnapshot.telemetry ||
    engineAutoUpdate.value !== initialSnapshot.engineAutoUpdate ||
    updateChannel.value !== initialSnapshot.updateChannel
  )
})

const lastCheckedRelative = computed(() => {
  if (!lastChecked.value) return '—'
  const diff = Date.now() - lastChecked.value.getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'ahora'
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d`
  return lastChecked.value.toLocaleDateString()
})

/* Acciones */
function manualCheck() {
  if (checking.value) return
  checking.value = true
  setTimeout(() => {
    lastChecked.value = new Date()
    // Simulación: bump versión en canal dev
    if (updateChannel.value === 'dev') {
      currentVersion.value = increasePatch(currentVersion.value)
    }
    checking.value = false
  }, 1200)
}

function increasePatch(ver: string) {
  const parts = ver.split('.')
  const patch = Number(parts.pop() || '0') + 1
  return [...parts, patch].join('.')
}

function clearCaches() {
  // Placeholder de limpieza (cachés internos, shader cache, etc.)
  console.info('[SystemView] Limpiar cachés (mock)')
}

function resetAll() {
  hardwareAcceleration.value = initialSnapshot.hardwareAcceleration
  gpuRaster.value = initialSnapshot.gpuRaster
  smoothScrolling.value = initialSnapshot.smoothScrolling
  batterySaver.value = initialSnapshot.batterySaver
  crashReports.value = initialSnapshot.crashReports
  telemetry.value = initialSnapshot.telemetry
  engineAutoUpdate.value = initialSnapshot.engineAutoUpdate
  updateChannel.value = initialSnapshot.updateChannel as typeof updateChannel.value
}

function refreshPerf() {
  // Ajustes aleatorios simulados para métricas
  perf.cpuLoad = clamp(perf.cpuLoad + randDelta(-5, 8), 0, 95)
  perf.memUsed = clamp(perf.memUsed + randDelta(-64, 80), 128, 8192)
  perf.processes = clamp(perf.processes + randDelta(-2, 3), 4, 64)
}

function randDelta(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}
function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}
</script>

<style scoped>
/* Espacio reservado para estilos específicos adicionales si son necesarios en el futuro. */
</style>
