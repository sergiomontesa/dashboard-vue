<template>
  <div class="p-8 pb-24 max-w-6xl space-y-12">
    <!-- Header -->
    <header class="space-y-2">
      <h1 class="text-2xl font-semibold tracking-tight">
        Innovaciones de la inteligencia artificial
      </h1>
      <p class="text-neutral-600 dark:text-neutral-300 text-sm leading-relaxed max-w-3xl">
        Activa y configura características potenciadas por modelos de IA: resumen de contenidos,
        ayuda contextual, autocompletado inteligente y análisis predictivo. Esta vista es un
        esqueleto inicial sin integración real todavía.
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
              Control maestro y nivel de experimentación global.
            </p>
          </div>

          <div class="grid sm:grid-cols-2 gap-6">
            <label class="space-y-1">
              <span class="text-sm font-medium">Nivel experimental</span>
              <select v-model="experimentTier" class="select h-10">
                <option value="stable">Estable</option>
                <option value="beta">Beta</option>
                <option value="labs">Labs (experimental)</option>
              </select>
            </label>

            <label class="space-y-1">
              <span class="text-sm font-medium">Modelo preferido (mock)</span>
              <select v-model="preferredModel" class="select h-10">
                <option value="fast">Rápido</option>
                <option value="balanced">Balanceado</option>
                <option value="quality">Calidad</option>
              </select>
            </label>
          </div>

          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Habilitar funciones IA</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Punto de activación general para todos los módulos de IA.
                </span>
              </div>
              <ToggleSwitch v-model="aiEnabled" />
            </div>
            <div
              class="option-row"
              :class="!aiEnabled ? 'opacity-50 pointer-events-none select-none' : ''"
            >
              <div class="flex flex-col">
                <span class="font-medium">Enviar telemetría anónima</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Ayuda a mejorar sugerencias (sin contenido sensible; placeholder).
                </span>
              </div>
              <ToggleSwitch v-model="telemetry" />
            </div>
          </div>
        </div>

        <!-- Bloque: Funciones asistidas -->
        <div
          class="card-elevated p-6 space-y-6"
          :class="!aiEnabled ? 'opacity-50 pointer-events-none select-none' : ''"
        >
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Funciones asistidas
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Activa módulos específicos que aprovechan modelos generativos / predictivos.
            </p>
          </div>

          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Autocompletado contextual</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Sugiere finalizaciones en formularios o campos de texto (mock).
                </span>
              </div>
              <ToggleSwitch v-model="contextAutocomplete" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Resúmenes rápidos</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Genera un resumen aproximado de contenidos largos visibles.
                </span>
              </div>
              <ToggleSwitch v-model="summarization" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Traducción asistida</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Apoya la traducción automática con correcciones mejoradas.
                </span>
              </div>
              <ToggleSwitch v-model="assistTranslation" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Detección de tono</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Analiza el tono general del texto (informativo, confianza, etc.).
                </span>
              </div>
              <ToggleSwitch v-model="toneDetection" />
            </div>
          </div>

          <div class="grid sm:grid-cols-3 gap-6 pt-4">
            <label class="space-y-1">
              <span class="text-sm font-medium">Latencia objetivo</span>
              <select v-model="latencyTarget" class="select h-10">
                <option value="low">Baja</option>
                <option value="balanced">Balanceada</option>
                <option value="quality">Calidad</option>
              </select>
            </label>
            <label class="space-y-1">
              <span class="text-sm font-medium">Máx. tokens (mock)</span>
              <input v-model.number="maxTokens" type="number" min="64" max="8192" class="input" />
            </label>
            <label class="space-y-1">
              <span class="text-sm font-medium">Temperatura (mock)</span>
              <input
                v-model.number="temperature"
                type="number"
                step="0.1"
                min="0"
                max="2"
                class="input"
              />
            </label>
          </div>
        </div>

        <!-- Bloque: Controles de seguridad -->
        <div
          class="card-elevated p-6 space-y-6"
          :class="!aiEnabled ? 'opacity-50 pointer-events-none select-none' : ''"
        >
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Seguridad y moderación
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Ajustes preliminares para filtrar o degradar ciertas respuestas (placeholder).
            </p>
          </div>
          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Moderación básica</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Aplica un filtro de contenido general (no bloqueante).
                </span>
              </div>
              <ToggleSwitch v-model="moderationBasic" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Enmascarar datos aparentes</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Intenta detectar y difuminar tokens que parezcan datos sensibles.
                </span>
              </div>
              <ToggleSwitch v-model="maskSensitive" />
            </div>
          </div>
        </div>

        <!-- Placeholder -->
        <div
          class="border border-dashed rounded-lg p-6 text-sm text-neutral-500 dark:text-neutral-400"
        >
          <p class="leading-relaxed">
            En futuras versiones:
            <strong>memoria conversacional persistente</strong>
            ,
            <strong>caché semántica</strong>
            , monitor de
            <strong>coste estimado</strong>
            , panel de
            <strong>explicabilidad</strong>
            y flujos de
            <strong>aprobación humana</strong>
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
              IA global:
              <span class="font-medium">{{ aiEnabled ? 'Activa' : 'Inactiva' }}</span>
            </li>
            <li>
              Nivel:
              <span class="font-medium capitalize">{{ experimentTier }}</span>
            </li>
            <li>
              Modelo:
              <span class="font-medium capitalize">{{ preferredModel }}</span>
            </li>
            <li>
              Funciones:
              <span class="font-medium">{{ enabledFeaturesCount }}</span>
            </li>
            <li>
              T°:
              <span class="font-medium">{{ temperature }}</span>
              • Tokens:
              <span class="font-medium">{{ maxTokens }}</span>
            </li>
            <li>
              Telemetría:
              <span class="font-medium">{{ telemetry ? 'Sí' : 'No' }}</span>
            </li>
          </ul>
          <button class="btn btn-outline btn-xs w-full" :disabled="!hasChanges" @click="resetAll">
            Restablecer cambios
          </button>
        </div>

        <!-- Métricas simuladas -->
        <div
          class="card-elevated p-6 space-y-4"
          :class="!aiEnabled ? 'opacity-50 pointer-events-none select-none' : ''"
        >
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Métricas (mock)
          </h2>
          <ul class="text-[13px] space-y-1 text-neutral-600 dark:text-neutral-400">
            <li>Consultas estimadas/min: {{ metrics.qpm }}</li>
            <li>Latencia promedio: {{ metrics.latencyMs }} ms</li>
            <li>Uso contexto prom.: {{ metrics.avgTokens }} tokens</li>
          </ul>
          <button class="btn btn-ghost btn-xs w-full" @click="refreshMetrics">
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

/* Estado principal */
const aiEnabled = ref(true)
const experimentTier = ref<'stable' | 'beta' | 'labs'>('stable')
const preferredModel = ref<'fast' | 'balanced' | 'quality'>('balanced')

const telemetry = ref(false)

/* Funciones específicas */
const contextAutocomplete = ref(true)
const summarization = ref(false)
const assistTranslation = ref(true)
const toneDetection = ref(false)

/* Ajustes de generación (mock) */
const latencyTarget = ref<'low' | 'balanced' | 'quality'>('balanced')
const maxTokens = ref(512)
const temperature = ref(0.7)

/* Seguridad */
const moderationBasic = ref(true)
const maskSensitive = ref(false)

/* Métricas simuladas */
const metrics = reactive({
  qpm: 18,
  latencyMs: 420,
  avgTokens: 310,
})

/* Snapshot inicial */
const initialSnapshot = Object.freeze({
  aiEnabled: aiEnabled.value,
  experimentTier: experimentTier.value,
  preferredModel: preferredModel.value,
  telemetry: telemetry.value,
  contextAutocomplete: contextAutocomplete.value,
  summarization: summarization.value,
  assistTranslation: assistTranslation.value,
  toneDetection: toneDetection.value,
  latencyTarget: latencyTarget.value,
  maxTokens: maxTokens.value,
  temperature: temperature.value,
  moderationBasic: moderationBasic.value,
  maskSensitive: maskSensitive.value,
})

/* Derivados */
const enabledFeaturesCount = computed(() => {
  return [contextAutocomplete.value, summarization.value, assistTranslation.value, toneDetection.value].filter(Boolean).length
})

const hasChanges = computed(() => {
  return (
    aiEnabled.value !== initialSnapshot.aiEnabled ||
    experimentTier.value !== initialSnapshot.experimentTier ||
    preferredModel.value !== initialSnapshot.preferredModel ||
    telemetry.value !== initialSnapshot.telemetry ||
    contextAutocomplete.value !== initialSnapshot.contextAutocomplete ||
    summarization.value !== initialSnapshot.summarization ||
    assistTranslation.value !== initialSnapshot.assistTranslation ||
    toneDetection.value !== initialSnapshot.toneDetection ||
    latencyTarget.value !== initialSnapshot.latencyTarget ||
    maxTokens.value !== initialSnapshot.maxTokens ||
    temperature.value !== initialSnapshot.temperature ||
    moderationBasic.value !== initialSnapshot.moderationBasic ||
    maskSensitive.value !== initialSnapshot.maskSensitive
  )
})

/* Acciones */
function resetAll() {
  aiEnabled.value = initialSnapshot.aiEnabled
  experimentTier.value = initialSnapshot.experimentTier as typeof experimentTier.value
  preferredModel.value = initialSnapshot.preferredModel as typeof preferredModel.value
  telemetry.value = initialSnapshot.telemetry
  contextAutocomplete.value = initialSnapshot.contextAutocomplete
  summarization.value = initialSnapshot.summarization
  assistTranslation.value = initialSnapshot.assistTranslation
  toneDetection.value = initialSnapshot.toneDetection
  latencyTarget.value = initialSnapshot.latencyTarget as typeof latencyTarget.value
  maxTokens.value = initialSnapshot.maxTokens
  temperature.value = initialSnapshot.temperature
  moderationBasic.value = initialSnapshot.moderationBasic
  maskSensitive.value = initialSnapshot.maskSensitive
}

function refreshMetrics() {
  // Simulación simple
  metrics.qpm = clamp(metrics.qpm + randDelta(-4, 6), 1, 120)
  metrics.latencyMs = clamp(metrics.latencyMs + randDelta(-50, 60), 120, 1500)
  metrics.avgTokens = clamp(metrics.avgTokens + randDelta(-80, 90), 64, 4096)
}

/* Utilidades mock */
function randDelta(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}
function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}
</script>

<style scoped>
/* Espacio para estilos específicos adicionales futuros (p.ej. badges de estado, diagramas). */
</style>
