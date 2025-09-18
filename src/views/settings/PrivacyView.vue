<template>
  <div class="p-8 pb-24 max-w-5xl space-y-10">
    <!-- Header -->
    <header class="space-y-2">
      <h1 class="text-2xl font-semibold tracking-tight">Privacidad, búsqueda y servicios</h1>
      <p class="text-neutral-600 dark:text-neutral-300 text-sm leading-relaxed max-w-3xl">
        Configuración básica de privacidad. Esta vista es un esqueleto inicial listo para ampliarse
        con controles reales (permiso de sitios, borrado de datos, protección contra rastreo, etc.).
      </p>
    </header>

    <!-- Bloque: Búsqueda (placeholder) -->
    <section class="card-elevated p-6 space-y-4">
      <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
        Motor de búsqueda
      </h2>
      <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
        Selecciona el motor de búsqueda predeterminado usado en la barra de direcciones.
      </p>
      <div class="grid sm:grid-cols-2 gap-4">
        <label class="space-y-1">
          <span class="text-sm font-medium">Motor predeterminado</span>
          <select class="select h-10" v-model="searchEngine">
            <option value="duckduckgo">DuckDuckGo</option>
            <option value="google">Google</option>
            <option value="bing">Bing</option>
            <option value="brave">Brave</option>
          </select>
        </label>
        <label class="space-y-1">
          <span class="text-sm font-medium">Sugerencias</span>
          <select class="select h-10" v-model="suggestionsMode">
            <option value="all">Completas</option>
            <option value="minimal">Mínimas</option>
            <option value="none">Desactivadas</option>
          </select>
        </label>
      </div>
    </section>

    <!-- Bloque: Privacidad básica -->
    <section class="card-elevated p-6 space-y-4">
      <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
        Controles rápidos
      </h2>
      <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
        <div class="option-row">
          <div class="flex flex-col">
            <span class="font-medium">Bloquear cookies de terceros</span>
            <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Restringe cookies que no pertenezcan al dominio visitado.
            </span>
          </div>
          <ToggleSwitch v-model="blockThirdParty" />
        </div>
        <div class="option-row">
          <div class="flex flex-col">
            <span class="font-medium">Protección contra rastreo</span>
            <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Reduce fingerprinting y solicitudes a dominios conocidos de tracking.
            </span>
          </div>
          <ToggleSwitch v-model="trackingProtection" />
        </div>
        <div class="option-row">
          <div class="flex flex-col">
            <span class="font-medium">Enviar señal “Do Not Track”</span>
            <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Indica a los sitios que prefieres no ser rastreado (no todos la respetan).
            </span>
          </div>
          <ToggleSwitch v-model="doNotTrack" />
        </div>
        <div class="option-row">
          <div class="flex flex-col">
            <span class="font-medium">Autocompletar formularios</span>
            <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Guarda y sugiere datos básicos (nombre, dirección, email).
            </span>
          </div>
          <ToggleSwitch v-model="formAutofill" />
        </div>
      </div>
    </section>

    <!-- Bloque: Limpieza / borrado -->
    <section class="card-elevated p-6 space-y-5">
      <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
        Limpieza rápida
      </h2>
      <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
        Accesos directos para limpiar datos locales del navegador.
      </p>
      <div class="flex flex-wrap gap-3">
        <button class="btn btn-outline btn-base" @click="queueAction('cache')">Borrar caché</button>
        <button class="btn btn-outline btn-base" @click="queueAction('cookies')">
          Borrar cookies
        </button>
        <button class="btn btn-outline btn-base" @click="queueAction('history')">
          Limpiar historial
        </button>
        <button
          class="btn btn-outline btn-base"
          @click="queueAction('all')"
          :disabled="pendingActions.length > 0"
        >
          Limpieza completa
        </button>
      </div>
      <div
        v-if="pendingActions.length"
        class="mt-2 text-[12px] text-neutral-500 dark:text-neutral-400 flex flex-wrap gap-2 items-center"
      >
        <span>Acciones en cola:</span>
        <code
          v-for="a in pendingActions"
          :key="a"
          class="px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-700 text-[11px]"
        >
          {{ a }}
        </code>
        <button class="btn btn-soft btn-xs" @click="executeQueue">Ejecutar</button>
        <button class="btn btn-ghost btn-xs" @click="pendingActions = []">Cancelar</button>
      </div>
    </section>

    <!-- Bloque: Placeholder de futuras secciones -->
    <section
      class="border border-dashed rounded-lg p-6 text-sm text-neutral-500 dark:text-neutral-400"
    >
      <p class="leading-relaxed">
        Aquí puedes añadir futuros módulos:
        <strong>permisos granulares</strong>
        , gestión de
        <strong>sensores</strong>
        , aislamiento de sitios, panel de
        <strong>bloqueo de scripts</strong>
        , integración con listas de bloqueo y más.
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'

const searchEngine = ref<'duckduckgo' | 'google' | 'bing' | 'brave'>('duckduckgo')
const suggestionsMode = ref<'all' | 'minimal' | 'none'>('all')

const blockThirdParty = ref(true)
const trackingProtection = ref(true)
const doNotTrack = ref(false)
const formAutofill = ref(true)

const pendingActions = ref<string[]>([])

function queueAction(action: string) {
  if (!pendingActions.value.includes(action)) {
    pendingActions.value.push(action)
  }
}

function executeQueue() {
  // Placeholder: aquí se ejecutarían las operaciones reales de limpieza.
  console.info('[PrivacyView] Ejecutando acciones:', pendingActions.value)
  pendingActions.value = []
}
</script>

<style scoped>
/* Ajustes mínimos específicos de la vista (si hicieran falta más adelante). */
</style>
