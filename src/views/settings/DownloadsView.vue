<template>
  <div class="p-8 pb-24 max-w-6xl space-y-12">
    <!-- Header -->
    <header class="space-y-2">
      <h1 class="text-2xl font-semibold tracking-tight">Descargas</h1>
      <p class="text-neutral-600 dark:text-neutral-300 text-sm leading-relaxed max-w-3xl">
        Ajustes básicos de la gestión de descargas. Vista esqueleto preparada para ampliaciones:
        integraciones con antivirus, límites de ancho de banda, políticas corporativas y más.
      </p>
    </header>

    <div class="grid xl:grid-cols-[1fr_340px] gap-10 items-start">
      <!-- Columna principal -->
      <section class="space-y-10">
        <!-- Bloque: Ubicación y organización -->
        <div class="card-elevated p-6 space-y-6">
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Ubicación y organización
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Define dónde se guardan los archivos descargados y el comportamiento predeterminado.
            </p>
          </div>

          <div class="grid sm:grid-cols-2 gap-6">
            <label class="space-y-1">
              <span class="text-sm font-medium">Carpeta de descargas</span>
              <input
                v-model.trim="downloadDir"
                type="text"
                class="input"
                placeholder="C:\\Usuarios\\usuario\\Descargas"
                aria-describedby="dir-hint"
              />
              <p id="dir-hint" class="text-[11px] text-neutral-500 dark:text-neutral-400">
                Ruta local o montada. (No validación real en este esqueleto.)
              </p>
            </label>

            <label class="space-y-1">
              <span class="text-sm font-medium">Subcarpetas automáticas</span>
              <select v-model="subfolderStrategy" class="select h-10">
                <option value="none">Sin subcarpetas</option>
                <option value="type">Por tipo de archivo</option>
                <option value="domain">Por dominio origen</option>
                <option value="year-month">Por año/mes</option>
              </select>
            </label>
          </div>

          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Preguntar destino cada vez</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Muestra un diálogo para elegir la ubicación antes de guardar.
                </span>
              </div>
              <ToggleSwitch v-model="askEveryTime" />
            </div>
            <div class="option-row" v-if="subfolderStrategy !== 'none'">
              <div class="flex flex-col">
                <span class="font-medium">Crear subcarpetas si no existen</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Genera automáticamente la estructura necesaria.
                </span>
              </div>
              <ToggleSwitch v-model="autoCreateSubfolders" />
            </div>
          </div>
        </div>

        <!-- Bloque: Comportamiento -->
        <div class="card-elevated p-6 space-y-6">
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Comportamiento
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Acciones que se aplican durante y justo después de completar las descargas.
            </p>
          </div>

          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Mostrar panel al descargar</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Abre la vista de descargas en la parte inferior cuando se inicia una nueva.
                </span>
              </div>
              <ToggleSwitch v-model="showPanelOnStart" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Reanudar descargas fallidas</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Intenta continuar automáticamente descargas interrumpidas.
                </span>
              </div>
              <ToggleSwitch v-model="autoResume" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Notificación al completar</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Muestra una notificación del sistema al finalizar.
                </span>
              </div>
              <ToggleSwitch v-model="notifyOnComplete" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Limitar descargas paralelas</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Ayuda a gestionar el ancho de banda (placeholder, sin lógica real).
                </span>
              </div>
              <ToggleSwitch v-model="limitParallel" />
            </div>
          </div>

          <div v-if="limitParallel" class="mt-4 grid sm:grid-cols-2 gap-6">
            <label class="space-y-1">
              <span class="text-sm font-medium">Máximo simultáneas</span>
              <input
                type="number"
                min="1"
                max="10"
                class="input w-full"
                v-model.number="maxParallel"
              />
            </label>
            <label class="space-y-1">
              <span class="text-sm font-medium">Tiempo espera (s)</span>
              <input
                type="number"
                min="5"
                max="300"
                class="input w-full"
                v-model.number="queueDelay"
              />
            </label>
          </div>
        </div>

        <!-- Bloque: Limpieza -->
        <div class="card-elevated p-6 space-y-6">
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Limpieza
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Reglas básicas para reducir desorden en el listado de descargas.
            </p>
          </div>

          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Limpiar lista al salir</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Oculta las descargas completadas cuando finaliza la sesión.
                </span>
              </div>
              <ToggleSwitch v-model="clearOnExit" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Ocultar completadas inmediatamente</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  No mantiene elementos ya finalizados en la lista visible.
                </span>
              </div>
              <ToggleSwitch v-model="hideCompletedInstantly" />
            </div>
          </div>
        </div>

        <!-- Placeholder futuro -->
        <div
          class="border border-dashed rounded-lg p-6 text-sm text-neutral-500 dark:text-neutral-400"
        >
          <p class="leading-relaxed">
            Próximas funciones candidatas:
            <strong>control de ancho de banda</strong>
            ,
            <strong>verificación de integridad</strong>
            , detección de
            <strong>malware</strong>
            , listas de
            <strong>descargas permitidas/bloqueadas</strong>
            , y exportación de
            <strong>historial</strong>
            .
          </p>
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
              Carpeta:
              <span class="font-medium truncate inline-block max-w-[180px]" :title="downloadDir">
                {{ downloadDir || '—' }}
              </span>
            </li>
            <li>
              Subcarpetas:
              <span class="font-medium">{{ subfolderStrategyLabel }}</span>
            </li>
            <li>
              Preguntar destino:
              <span class="font-medium">{{ askEveryTime ? 'Sí' : 'No' }}</span>
            </li>
            <li>
              Notificar:
              <span class="font-medium">{{ notifyOnComplete ? 'Sí' : 'No' }}</span>
            </li>
            <li v-if="limitParallel">
              Límite:
              <span class="font-medium">{{ maxParallel }} ({{ queueDelay }}s)</span>
            </li>
          </ul>
          <button class="btn btn-outline btn-xs w-full" :disabled="!hasChanges" @click="resetAll">
            Restablecer ajustes
          </button>
        </div>

        <!-- Descargas recientes (mock) -->
        <div class="card-elevated p-6 space-y-4">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Recientes (mock)
          </h2>
          <ul class="space-y-2 text-[13px] text-neutral-600 dark:text-neutral-400">
            <li v-for="d in recentDownloads" :key="d.id" class="flex justify-between gap-4">
              <span class="truncate max-w-[160px]" :title="d.name">{{ d.name }}</span>
              <span class="text-neutral-400 dark:text-neutral-500 shrink-0">{{ d.status }}</span>
            </li>
          </ul>
          <button class="btn btn-ghost btn-xs w-full" disabled>Ver todo</button>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'

/* Estado principal */
const downloadDir = ref('')
const subfolderStrategy = ref<'none' | 'type' | 'domain' | 'year-month'>('none')
const askEveryTime = ref(false)
const autoCreateSubfolders = ref(true)

const showPanelOnStart = ref(true)
const autoResume = ref(true)
const notifyOnComplete = ref(true)
const limitParallel = ref(false)
const maxParallel = ref(3)
const queueDelay = ref(30)

const clearOnExit = ref(false)
const hideCompletedInstantly = ref(false)

const initialSnapshot = reactive({
  downloadDir: downloadDir.value,
  subfolderStrategy: subfolderStrategy.value,
  askEveryTime: askEveryTime.value,
  autoCreateSubfolders: autoCreateSubfolders.value,
  showPanelOnStart: showPanelOnStart.value,
  autoResume: autoResume.value,
  notifyOnComplete: notifyOnComplete.value,
  limitParallel: limitParallel.value,
  maxParallel: maxParallel.value,
  queueDelay: queueDelay.value,
  clearOnExit: clearOnExit.value,
  hideCompletedInstantly: hideCompletedInstantly.value,
})

/* Mock descargas recientes */
const recentDownloads = ref(
  [
    { id: '1', name: 'informe_q1.pdf', status: 'OK' },
    { id: '2', name: 'video-demo.mp4', status: 'OK' },
    { id: '3', name: 'archivo.zip', status: 'OK' },
    { id: '4', name: 'app_installer.exe', status: 'Pend.' },
  ].slice(0, 4)
)

/* Cómputos */
const subfolderStrategyLabel = computed(() => {
  switch (subfolderStrategy.value) {
    case 'none':
      return 'Ninguna'
    case 'type':
      return 'Por tipo'
    case 'domain':
      return 'Por dominio'
    case 'year-month':
      return 'Año/Mes'
  }
})

const hasChanges = computed(() => {
  return (
    downloadDir.value !== initialSnapshot.downloadDir ||
    subfolderStrategy.value !== initialSnapshot.subfolderStrategy ||
    askEveryTime.value !== initialSnapshot.askEveryTime ||
    autoCreateSubfolders.value !== initialSnapshot.autoCreateSubfolders ||
    showPanelOnStart.value !== initialSnapshot.showPanelOnStart ||
    autoResume.value !== initialSnapshot.autoResume ||
    notifyOnComplete.value !== initialSnapshot.notifyOnComplete ||
    limitParallel.value !== initialSnapshot.limitParallel ||
    maxParallel.value !== initialSnapshot.maxParallel ||
    queueDelay.value !== initialSnapshot.queueDelay ||
    clearOnExit.value !== initialSnapshot.clearOnExit ||
    hideCompletedInstantly.value !== initialSnapshot.hideCompletedInstantly
  )
})

/* Reset */
function resetAll() {
  downloadDir.value = initialSnapshot.downloadDir
  subfolderStrategy.value = initialSnapshot.subfolderStrategy
  askEveryTime.value = initialSnapshot.askEveryTime
  autoCreateSubfolders.value = initialSnapshot.autoCreateSubfolders
  showPanelOnStart.value = initialSnapshot.showPanelOnStart
  autoResume.value = initialSnapshot.autoResume
  notifyOnComplete.value = initialSnapshot.notifyOnComplete
  limitParallel.value = initialSnapshot.limitParallel
  maxParallel.value = initialSnapshot.maxParallel
  queueDelay.value = initialSnapshot.queueDelay
  clearOnExit.value = initialSnapshot.clearOnExit
  hideCompletedInstantly.value = initialSnapshot.hideCompletedInstantly
}
</script>

<style scoped>
/* Área reservada para estilos específicos futuros si se requieren. */
</style>
