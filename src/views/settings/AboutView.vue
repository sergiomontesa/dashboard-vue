<template>
  <div class="p-8 pb-24 max-w-5xl space-y-12">
    <!-- Encabezado principal -->
    <header class="space-y-2">
      <h1 class="text-2xl font-semibold tracking-tight">Acerca de</h1>
      <p class="text-neutral-600 dark:text-neutral-300 text-sm leading-relaxed max-w-3xl">
        Información general de la aplicación, versión, créditos y enlaces de soporte. Esta vista es
        un esqueleto inicial; puedes ampliarla con datos dinámicos de compilación, hash de commit,
        métricas de entorno, licencia y recursos de la comunidad.
      </p>
    </header>

    <!-- Información de la aplicación -->
    <section class="card-elevated p-6 space-y-6">
      <div class="flex flex-col gap-1">
        <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
          Información de la aplicación
        </h2>
        <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
          Datos básicos expuestos a la interfaz. Pueden proceder de variables de entorno o de un
          servicio interno.
        </p>
      </div>

      <ul class="divide-y divide-neutral-200 dark:divide-neutral-700 text-sm">
        <li class="py-3 flex justify-between gap-6">
          <span class="text-neutral-500 dark:text-neutral-400">Nombre</span>
          <span class="font-medium">{{ appName }}</span>
        </li>
        <li class="py-3 flex justify-between gap-6">
          <span class="text-neutral-500 dark:text-neutral-400">Versión</span>
          <span class="font-medium font-mono">{{ appVersion }}</span>
        </li>
        <li class="py-3 flex justify-between gap-6">
          <span class="text-neutral-500 dark:text-neutral-400">Modo de compilación</span>
          <span class="font-medium capitalize">
            {{ buildMode }}
          </span>
        </li>
        <li class="py-3 flex justify-between gap-6">
          <span class="text-neutral-500 dark:text-neutral-400">Fecha de carga</span>
          <time class="font-medium" :dateTime="buildTimeISO" :title="buildTimeISO">
            {{ buildTimeHuman }}
          </time>
        </li>
        <li class="py-3 flex justify-between gap-6">
          <span class="text-neutral-500 dark:text-neutral-400">Hash corto (mock)</span>
          <span class="font-medium font-mono">{{ shortCommit || '—' }}</span>
        </li>
      </ul>

      <div class="pt-2 text-[12px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
        Si necesitas reportar un problema, incluye la versión y el hash corto (si está disponible).
      </div>
    </section>

    <!-- Créditos y dependencias (placeholder) -->
    <section class="card-elevated p-6 space-y-6">
      <div class="flex flex-col gap-1">
        <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
          Créditos y dependencias
        </h2>
        <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
          Lista no exhaustiva de tecnologías empleadas. Sustituye / amplía con datos generados en
          build.
        </p>
      </div>

      <div class="grid sm:grid-cols-2 gap-5 text-sm">
        <ul class="space-y-2">
          <li v-for="lib in leftDeps" :key="lib.name" class="flex justify-between gap-4">
            <span class="truncate" :title="lib.desc">{{ lib.name }}</span>
            <span class="text-neutral-500 dark:text-neutral-400 font-mono text-[11px]">
              {{ lib.version }}
            </span>
          </li>
        </ul>
        <ul class="space-y-2">
          <li v-for="lib in rightDeps" :key="lib.name" class="flex justify-between gap-4">
            <span class="truncate" :title="lib.desc">{{ lib.name }}</span>
            <span class="text-neutral-500 dark:text-neutral-400 font-mono text-[11px]">
              {{ lib.version }}
            </span>
          </li>
        </ul>
      </div>

      <div class="text-[11px] text-neutral-500 dark:text-neutral-400">
        Nota: versiones mostradas orientativas (mock). Para valores reales, generar un manifiesto en
        build.
      </div>
    </section>

    <!-- Licencia / Legal (placeholder) -->
    <section class="card-elevated p-6 space-y-6">
      <div class="flex flex-col gap-1">
        <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
          Licencia y legal
        </h2>
        <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
          Sustituye este bloque por el texto real de la licencia (MIT, Apache 2.0, Propietaria,
          etc.) y enlaces a avisos de terceros.
        </p>
      </div>

      <div
        class="rounded-md border border-dashed border-neutral-300 dark:border-neutral-600 p-4 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300 bg-neutral-50 dark:bg-neutral-800/40"
      >
        <p class="mb-2 font-semibold text-neutral-700 dark:text-neutral-200">
          Ejemplo (placeholder):
        </p>
        <p>
          Copyright © {{ currentYear }} {{ appName }}. Se concede permiso para usar, copiar y/o
          distribuir este software con o sin modificación bajo los términos que se definan en la
          licencia oficial del proyecto.
        </p>
      </div>
    </section>

    <!-- Soporte / Contacto -->
    <section class="card-elevated p-6 space-y-6">
      <div class="flex flex-col gap-1">
        <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
          Soporte y contacto
        </h2>
        <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
          Canales básicos para incidencias, sugerencias o colaboración.
        </p>
      </div>

      <ul class="text-sm space-y-3">
        <li class="flex items-center justify-between gap-6">
          <span class="text-neutral-600 dark:text-neutral-300">Correo de soporte</span>
          <a
            class="u-link text-[13px] truncate max-w-[220px]"
            :href="`mailto:${contactEmail}`"
            :title="contactEmail"
          >
            {{ contactEmail }}
          </a>
        </li>
        <li class="flex items-center justify-between gap-6">
          <span class="text-neutral-600 dark:text-neutral-300">Documentación (placeholder)</span>
          <button class="btn btn-ghost btn-xs" disabled>Próximamente</button>
        </li>
        <li class="flex items-center justify-between gap-6">
          <span class="text-neutral-600 dark:text-neutral-300">Reportar incidencia</span>
          <button class="btn btn-outline btn-xs" @click="mockReport">Abrir formulario</button>
        </li>
      </ul>

      <div class="pt-2 text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
        Al enviar incidencias, incluye pasos de reproducción y capturas si es posible.
      </div>
    </section>

    <!-- Placeholder final -->
    <section
      class="border border-dashed rounded-lg p-6 text-sm text-neutral-500 dark:text-neutral-400"
    >
      <p class="leading-relaxed">
        Próximas extensiones de esta vista:
        <strong>changelog dinámico</strong>
        , verificación de
        <strong>integridad de build</strong>
        , estado de
        <strong>servicios externos</strong>
        y panel de
        <strong>actualizaciones disponibles</strong>
        .
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { APP_NAME, APP_VERSION, APP_CONTACT_EMAIL, APP_COPYRIGHT_YEAR } from '@/constants/app'

interface DepInfo {
  name: string
  version: string
  desc: string
}

/* Simulación de dependencias (placeholder). */
const deps: DepInfo[] = [
  { name: 'Vue', version: '3.x', desc: 'Framework progresivo' },
  { name: 'Vue Router', version: '4.x', desc: 'Enrutador oficial' },
  { name: 'Pinia', version: '2.x', desc: 'Store state management' },
  { name: 'Vite', version: '5.x', desc: 'Herramienta de build' },
  { name: 'TypeScript', version: '5.x', desc: 'Tipado estático' },
  { name: 'TailwindCSS', version: '4.x', desc: 'Estilos utilitarios' },
  { name: 'Heroicons', version: '2.x', desc: 'Iconografía' },
  { name: 'Axios (opcional)', version: '1.x', desc: 'Cliente HTTP' },
]

const midpoint = Math.ceil(deps.length / 2)
const leftDeps = deps.slice(0, midpoint)
const rightDeps = deps.slice(midpoint)

/* Datos de build simulados */
const buildMode = import.meta.env.MODE || 'desconocido'
const buildTimeISO = new Date().toISOString() // Podrías inyectar un valor real en tiempo de build
const buildTimeHuman = new Date().toLocaleString()
const shortCommit = '' // Rellenar en pipeline de CI con un define.

const appName = APP_NAME
const appVersion = APP_VERSION
const contactEmail = APP_CONTACT_EMAIL
const currentYear = APP_COPYRIGHT_YEAR

/* Acciones mock */
function mockReport() {
  console.info('[AboutView] Acción de reportar (placeholder)')
}

/* Example computed (para extensión futura) */
const versionTag = computed(() => {
  if (appVersion.includes('-beta')) return 'Beta'
  if (appVersion.includes('-rc')) return 'RC'
  return 'Stable'
})
</script>

<style scoped>
/* Espacio para estilos específicos futuros (gráficos, badges dinámicos, etc.) */
</style>
