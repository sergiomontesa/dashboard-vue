<template>
  <div class="p-8 max-w-6xl">
    <!-- Header -->
    <header class="mb-8">
      <h1 class="text-2xl font-semibold tracking-tight mb-2">Traducción automática</h1>
      <p class="text-neutral-600 dark:text-neutral-300 max-w-3xl text-sm leading-relaxed">
        Configura el comportamiento de traducción de páginas en idiomas que no hablas, define
        excepciones y el idioma objetivo preferido. Esta vista es una simulación (no realiza
        llamadas reales a servicios de traducción).
      </p>
    </header>

    <div class="grid gap-10 xl:grid-cols-[1fr_360px]">
      <!-- Columna izquierda: Configuración -->
      <section class="space-y-10">
        <!-- Estado general -->
        <div class="card-elevated p-6 space-y-6">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Ajustes generales
          </h2>
          <div class="space-y-5">
            <div class="flex items-center gap-4">
              <ToggleSwitch v-model="autoTranslate" aria-label="Activar traducción automática" />

              <div class="min-w-0">
                <p class="text-sm font-medium">Activar traducción automática</p>
                <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  {{
                    autoTranslate
                      ? 'Se ofrecerá traducir páginas en idiomas no dominados.'
                      : 'No se sugerirá traducir automáticamente páginas.'
                  }}
                </p>
              </div>
            </div>

            <div class="flex items-center gap-4">
              <ToggleSwitch
                v-model="offerOnKnown"
                :disabled="!autoTranslate"
                aria-label="Mostrar traducción aunque sepa el idioma"
              />

              <div class="min-w-0">
                <p class="text-sm font-medium">Mostrar traducción aunque sepa el idioma</p>

                <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  {{
                    offerOnKnown
                      ? 'Se permitirá forzar traducción de idiomas marcados como conocidos.'
                      : 'No se mostrará opción de traducir si el idioma está en tu lista conocida.'
                  }}
                </p>
              </div>
            </div>

            <fieldset class="space-y-2" :disabled="!autoTranslate">
              <label for="target-language" class="text-sm font-medium">
                Idioma objetivo preferido
              </label>
              <select
                id="target-language"
                v-model="targetLanguage"
                class="select h-10"
                :disabled="!autoTranslate"
              >
                <option
                  v-for="lang in availableTargetLanguages"
                  :key="lang.code"
                  :value="lang.code"
                >
                  {{ lang.label }}
                </option>
              </select>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                Se usará este idioma como destino por defecto para las traducciones.
              </p>
            </fieldset>
          </div>
        </div>

        <!-- Idiomas dominados -->
        <div class="card-elevated p-6 space-y-6">
          <div class="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2
                class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300"
              >
                Mis idiomas dominados
              </h2>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400 max-w-xl">
                No se ofrecerá traducir páginas en estos idiomas (a menos que habilites “Mostrar
                traducción aunque sepa el idioma”).
              </p>
            </div>
            <div class="flex gap-2">
              <button
                class="btn btn-ghost btn-xs"
                :disabled="!knownInput"
                @click="addKnownLanguage()"
              >
                Añadir
              </button>
            </div>
          </div>

          <form
            @submit.prevent="addKnownLanguage"
            class="flex flex-wrap gap-3"
            aria-label="Añadir idioma dominado"
          >
            <div class="flex-1 min-w-[220px]">
              <label class="sr-only" for="known-input">Idioma (código o nombre)</label>
              <input
                id="known-input"
                v-model.trim="knownInput"
                class="input"
                placeholder="Ej. es, en, francés..."
                autocomplete="off"
                spellcheck="false"
              />
            </div>
            <button type="submit" class="btn btn-primary btn-base" :disabled="!knownInput">
              Añadir idioma
            </button>
            <button
              type="button"
              class="btn btn-outline btn-base"
              :disabled="!knownLanguages.length"
              @click="resetKnown"
            >
              Restablecer
            </button>
          </form>

          <div
            v-if="!knownLanguages.length"
            class="border border-dashed rounded-md px-4 py-6 text-center text-[12px] text-neutral-500 dark:text-neutral-400"
          >
            Sin idiomas añadidos todavía.
          </div>
          <ul v-else class="flex flex-wrap gap-2" aria-label="Listado de idiomas dominados">
            <li
              v-for="lang in knownLanguages"
              :key="lang"
              class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] bg-neutral-100 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200"
            >
              <span>{{ lang }}</span>
              <button
                class="btn-icon h-5 w-5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
                :aria-label="`Eliminar ${lang}`"
                @click="removeKnown(lang)"
              >
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M6 18 18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </li>
          </ul>
        </div>

        <!-- Exclusiones (idiomas que no traducir aunque no sean dominados) -->
        <div class="card-elevated p-6 space-y-6">
          <div class="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2
                class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300"
              >
                Idiomas excluidos
              </h2>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400 max-w-xl">
                No se ofrecerá traducir estos idiomas aunque no estén en tu lista de “dominados”.
              </p>
            </div>
            <div class="flex gap-2">
              <button
                class="btn btn-ghost btn-xs"
                :disabled="!excludedInput"
                @click="addExcludedLanguage"
              >
                Añadir
              </button>
            </div>
          </div>

          <form
            @submit.prevent="addExcludedLanguage"
            class="flex flex-wrap gap-3"
            aria-label="Añadir idioma excluido"
          >
            <div class="flex-1 min-w-[220px]">
              <label class="sr-only" for="excluded-input">Idioma (código o nombre)</label>
              <input
                id="excluded-input"
                v-model.trim="excludedInput"
                class="input"
                placeholder="Ej. ru, árabe..."
                autocomplete="off"
                spellcheck="false"
              />
            </div>
            <button type="submit" class="btn btn-primary btn-base" :disabled="!excludedInput">
              Añadir idioma
            </button>
            <button
              type="button"
              class="btn btn-outline btn-base"
              :disabled="!excludedLanguages.length"
              @click="excludedLanguages = []"
            >
              Vaciar
            </button>
          </form>

          <div
            v-if="!excludedLanguages.length"
            class="border border-dashed rounded-md px-4 py-6 text-center text-[12px] text-neutral-500 dark:text-neutral-400"
          >
            Sin exclusiones definidas.
          </div>
          <ul v-else class="flex flex-wrap gap-2" aria-label="Listado de idiomas excluidos">
            <li
              v-for="lang in excludedLanguages"
              :key="lang"
              class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] bg-neutral-100 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200"
            >
              <span>{{ lang }}</span>
              <button
                class="btn-icon h-5 w-5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
                :aria-label="`Eliminar ${lang}`"
                @click="removeExcluded(lang)"
              >
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M6 18 18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </li>
          </ul>
        </div>

        <!-- Dominios excluidos -->
        <div class="card-elevated p-6 space-y-6">
          <div class="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2
                class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300"
              >
                Dominios excluidos
              </h2>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400 max-w-xl">
                Se omitirá la sugerencia de traducción en estos dominios (y subdominios).
              </p>
            </div>
            <div>
              <button class="btn btn-ghost btn-xs" :disabled="!domainInput" @click="addDomain">
                Añadir
              </button>
            </div>
          </div>

          <form
            @submit.prevent="addDomain"
            class="flex flex-wrap gap-3"
            aria-label="Añadir dominio excluido"
          >
            <div class="flex-1 min-w-[260px]">
              <label class="sr-only" for="domain-input">Dominio</label>
              <input
                id="domain-input"
                v-model.trim="domainInput"
                class="input"
                placeholder="Ej. example.com"
                autocomplete="off"
                spellcheck="false"
              />
            </div>
            <button type="submit" class="btn btn-primary btn-base" :disabled="!domainInput">
              Añadir dominio
            </button>
            <button
              type="button"
              class="btn btn-outline btn-base"
              :disabled="!excludedDomains.length"
              @click="excludedDomains = []"
            >
              Vaciar
            </button>
          </form>

          <div
            v-if="!excludedDomains.length"
            class="border border-dashed rounded-md px-4 py-6 text-center text-[12px] text-neutral-500 dark:text-neutral-400"
          >
            No hay dominios excluidos aún.
          </div>
          <ul v-else class="flex flex-wrap gap-2" aria-label="Listado de dominios excluidos">
            <li
              v-for="dom in excludedDomains"
              :key="dom"
              class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] bg-neutral-100 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200"
            >
              <span>{{ dom }}</span>
              <button
                class="btn-icon h-5 w-5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
                :aria-label="`Eliminar dominio ${dom}`"
                @click="removeDomain(dom)"
              >
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M6 18 18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </li>
          </ul>
        </div>

        <!-- Acciones -->
        <div class="flex flex-wrap gap-3 items-center">
          <button class="btn btn-primary btn-base" :disabled="saving || !hasChanges" @click="save">
            <span v-if="!saving">Guardar cambios</span>
            <span v-else class="inline-flex items-center gap-1">
              <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle
                  class="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-width="4"
                />
                <path
                  class="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4Z"
                />
              </svg>
              Guardando…
            </span>
          </button>
          <button
            class="btn btn-ghost btn-base"
            :disabled="saving || !hasChanges"
            @click="resetChanges"
          >
            Descartar
          </button>
          <p v-if="savedAt" class="text-[12px] text-neutral-500 dark:text-neutral-400 self-center">
            Guardado {{ savedAtRelative }}
          </p>
          <p
            v-else-if="!hasChanges && !saving"
            class="text-[12px] text-neutral-500 dark:text-neutral-400 self-center"
          >
            Sin cambios pendientes.
          </p>
        </div>
      </section>

      <!-- Columna derecha: Información -->
      <aside class="space-y-8">
        <section class="card-elevated p-5 space-y-4">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Resumen
          </h2>
          <div class="text-[13px] grid grid-cols-2 gap-4">
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Estado</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ autoTranslate ? 'Activo' : 'Inactivo' }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Destino</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ targetLanguageLabel }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Dominados</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ knownLanguages.length }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Excluidos (idiomas)</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ excludedLanguages.length }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Excluidos (dominios)</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ excludedDomains.length }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Ofrecer si conocido</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ offerOnKnown ? 'Sí' : 'No' }}
              </p>
            </div>
          </div>
        </section>

        <section class="card-elevated p-5 space-y-4">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Consejos
          </h2>
          <ul
            class="list-disc list-inside space-y-1 text-[13px] text-neutral-600 dark:text-neutral-400"
          >
            <li>Mantén una lista pequeña de idiomas dominados para sugerencias más precisas.</li>
            <li>Excluye dominios donde no quieras interrupciones (p.ej. intranet).</li>
            <li>Si traduces contenido técnico, revisa glosarios específicos manualmente.</li>
            <li>Desactiva la traducción si experimentas problemas de rendimiento.</li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'

interface Lang {
  code: string
  label: string
}

const availableTargetLanguages: Lang[] = [
  { code: 'es', label: 'Español' },
  { code: 'en', label: 'Inglés' },
  { code: 'fr', label: 'Francés' },
  { code: 'de', label: 'Alemán' },
  { code: 'pt', label: 'Portugués' },
  { code: 'it', label: 'Italiano' },
]

const autoTranslate = ref(true)
const offerOnKnown = ref(false)
const targetLanguage = ref<string>('es')

const knownLanguages = ref<string[]>(['es', 'en'])
const knownInput = ref('')
const excludedLanguages = ref<string[]>([])
const excludedInput = ref('')

const excludedDomains = ref<string[]>(['example.com'])
const domainInput = ref('')

// Snapshot para detectar cambios:
const snapshot = ref(takeSnapshot())

const saving = ref(false)
const savedAt = ref<Date | null>(null)

/* Computed */
const targetLanguageLabel = computed(
  () => availableTargetLanguages.find((l) => l.code === targetLanguage.value)?.label || targetLanguage.value
)

const hasChanges = computed(() => {
  const current = takeSnapshot()
  return JSON.stringify(current) !== JSON.stringify(snapshot.value)
})

const savedAtRelative = computed(() => {
  if (!savedAt.value) return ''
  const diff = Date.now() - savedAt.value.getTime()
  if (diff < 60_000) return 'hace unos segundos'
  if (diff < 3_600_000) return `hace ${Math.floor(diff / 60_000)} min`
  return savedAt.value.toLocaleTimeString()
})

/* Helpers */
function normalizeCodeOrName(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '-')
}

function addKnownLanguage() {
  if (!knownInput.value) return
  const code = normalizeCodeOrName(knownInput.value)
  if (code && !knownLanguages.value.includes(code)) {
    knownLanguages.value.push(code)
  }
  knownInput.value = ''
}

function removeKnown(code: string) {
  knownLanguages.value = knownLanguages.value.filter((c) => c !== code)
}

function resetKnown() {
  knownLanguages.value = ['es', 'en']
}

function addExcludedLanguage() {
  if (!excludedInput.value) return
  const code = normalizeCodeOrName(excludedInput.value)
  if (code && !excludedLanguages.value.includes(code) && !knownLanguages.value.includes(code)) {
    excludedLanguages.value.push(code)
  }
  excludedInput.value = ''
}

function removeExcluded(code: string) {
  excludedLanguages.value = excludedLanguages.value.filter((c) => c !== code)
}

function addDomain() {
  if (!domainInput.value) return
  const dom = domainInput.value.trim().toLowerCase()
  if (dom && /^[a-z0-9.-]+$/.test(dom) && !excludedDomains.value.includes(dom)) {
    excludedDomains.value.push(dom)
  }
  domainInput.value = ''
}

function removeDomain(dom: string) {
  excludedDomains.value = excludedDomains.value.filter((d) => d !== dom)
}

function takeSnapshot() {
  return {
    autoTranslate: autoTranslate.value,
    offerOnKnown: offerOnKnown.value,
    targetLanguage: targetLanguage.value,
    known: [...knownLanguages.value].sort(),
    excludedLangs: [...excludedLanguages.value].sort(),
    domains: [...excludedDomains.value].sort(),
  }
}

async function save() {
  saving.value = true
  await new Promise((r) => setTimeout(r, 700))
  snapshot.value = takeSnapshot()
  savedAt.value = new Date()
  saving.value = false
}

function resetChanges() {
  const snap = snapshot.value
  autoTranslate.value = snap.autoTranslate
  offerOnKnown.value = snap.offerOnKnown
  targetLanguage.value = snap.targetLanguage
  knownLanguages.value = [...snap.known]
  excludedLanguages.value = [...snap.excludedLangs]
  excludedDomains.value = [...snap.domains]
}
</script>

<style scoped>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  clip: rect(0 0 0 0);
  padding: 0;
  overflow: hidden;
  border: 0;
  white-space: nowrap;
}
</style>
