<template>
  <div class="p-8 max-w-6xl">
    <!-- Header -->
    <header class="mb-8">
      <h1 class="text-2xl font-semibold tracking-tight mb-2">Corrección ortográfica</h1>
      <p class="text-neutral-600 dark:text-neutral-300 max-w-3xl text-sm leading-relaxed">
        Gestiona los diccionarios usados para la corrección ortográfica, el estilo de subrayado, la
        detección automática y tu diccionario personal. (Vista demo sin persistencia real en
        servidor).
      </p>
    </header>

    <div class="grid gap-10 xl:grid-cols-[1fr_360px]">
      <!-- Columna izquierda -->
      <section class="space-y-10">
        <!-- Ajustes generales -->
        <div class="card-elevated p-6 space-y-6">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Ajustes generales
          </h2>
          <div class="space-y-5">
            <!-- Corrección ortográfica -->
            <div class="flex items-center gap-4">
              <ToggleSwitch
                v-model="enabled"
                aria-label="Corrección ortográfica"
                label-off="Corrección desactivada"
                label-on="Corrección activada"
              />
              <div>
                <p class="text-sm font-medium">Corrección ortográfica</p>
                <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  {{ enabled ? 'Activada para los idiomas seleccionados.' : 'Desactivada.' }}
                </p>
              </div>
            </div>

            <!-- Detección automática -->
            <div class="flex items-center gap-4">
              <ToggleSwitch
                v-model="autoDetect"
                :disabled="!enabled"
                aria-label="Detección automática de idioma"
                label-on="Detección automática activada"
                label-off="Detección automática desactivada"
              />
              <div>
                <p class="text-sm font-medium">Detección automática</p>
                <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  {{
                    autoDetect
                      ? 'Se detectará el idioma de cada campo de texto.'
                      : 'Sólo se aplican los diccionarios activados.'
                  }}
                </p>
              </div>
            </div>

            <!-- Estilo subrayado -->
            <div class="flex items-center gap-4">
              <ToggleSwitch
                :model-value="underlineStyle === 'wavy'"
                @update:modelValue="underlineStyle = $event ? 'wavy' : 'solid'"
                :disabled="!enabled"
                aria-label="Estilo de subrayado ondulado"
                label-on="Subrayado ondulado"
                label-off="Subrayado sólido"
              />
              <div>
                <p class="text-sm font-medium">Subrayado ondulado</p>
                <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Estilo actual:
                  <strong>{{ underlineStyleLabel }}</strong>
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- Diccionarios -->
        <div class="card-elevated p-6 space-y-6">
          <div class="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2
                class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300"
              >
                Diccionarios disponibles
              </h2>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400 max-w-xl">
                Activa los diccionarios que quieras usar (cuando la corrección esté habilitada).
              </p>
            </div>
            <div class="flex gap-2">
              <button
                class="btn btn-ghost btn-xs"
                :disabled="!enabled || activeDictionaryCodes.length === visibleDictionaries.length"
                @click="enableAllVisible"
              >
                Activar visibles
              </button>
              <button
                class="btn btn-ghost btn-xs"
                :disabled="!enabled || activeDictionaryCodes.length === 0"
                @click="disableAll"
              >
                Desactivar todos
              </button>
            </div>
          </div>

          <div class="flex flex-col gap-3 md:flex-row md:items-center">
            <div class="flex-1">
              <label class="sr-only" for="dict-search">Buscar diccionario</label>
              <input
                id="dict-search"
                v-model="dictSearch"
                type="text"
                class="input"
                placeholder="Buscar (ej. español, english, de)..."
                autocomplete="off"
                spellcheck="false"
                :disabled="!enabled"
              />
            </div>
            <div class="flex gap-4 flex-wrap text-[12px]">
              <label class="inline-flex items-center gap-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  class="h-3.5 w-3.5 rounded border-neutral-300 dark:border-neutral-600"
                  v-model="filterRegional"
                  :disabled="!enabled"
                />
                Variantes regionales
              </label>
            </div>
          </div>

          <div
            v-if="!enabled"
            class="p-4 text-sm rounded-md bg-neutral-100 dark:bg-neutral-800/60 text-neutral-600 dark:text-neutral-300"
          >
            Activa la corrección para gestionar diccionarios.
          </div>

          <div
            v-else
            class="border border-neutral-200 dark:border-neutral-700 rounded-md overflow-auto divide-y divide-neutral-200 dark:divide-neutral-700 max-h-[360px] u-scroll-thin bg-white dark:bg-neutral-800"
            role="listbox"
            aria-label="Lista de diccionarios"
          >
            <button
              v-for="dict in visibleDictionaries"
              :key="dict.code"
              class="w-full flex items-center gap-3 px-4 py-2 text-sm text-left hover:bg-neutral-100 dark:hover:bg-neutral-700/50 transition-colors"
              :class="
                isDictionaryActive(dict.code)
                  ? 'bg-blue-50/60 dark:bg-blue-900/20 text-blue-700 dark:text-blue-200 font-medium'
                  : 'text-neutral-700 dark:text-neutral-200'
              "
              role="option"
              :aria-selected="isDictionaryActive(dict.code)"
              @click="toggleDictionary(dict.code)"
            >
              <span
                class="w-2 h-2 rounded-full"
                :class="
                  isDictionaryActive(dict.code)
                    ? 'bg-blue-600'
                    : 'bg-neutral-300 dark:bg-neutral-600'
                "
              ></span>
              <span class="flex-1 truncate">
                {{ dict.label }}
                <span v-if="dict.variant" class="text-[11px] text-neutral-400 ml-1">
                  ({{ dict.variant }})
                </span>
              </span>
              <span
                v-if="isDictionaryActive(dict.code)"
                class="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-600 text-white font-semibold tracking-wide"
              >
                ON
              </span>
            </button>
            <div
              v-if="!visibleDictionaries.length"
              class="px-4 py-6 text-sm text-neutral-500 dark:text-neutral-400 text-center"
            >
              Sin coincidencias.
            </div>
          </div>
        </div>

        <!-- Diccionario personal -->
        <div class="card-elevated p-6 space-y-6">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Diccionario personal
          </h2>
          <p class="text-[12px] text-neutral-500 dark:text-neutral-400 max-w-2xl">
            Palabras añadidas manualmente (permitidas sin marcar error).
          </p>

          <form
            class="flex gap-3 flex-wrap"
            @submit.prevent="addCustomWord"
            aria-label="Añadir palabra al diccionario personal"
          >
            <div class="flex-1 min-w-[240px]">
              <label class="sr-only" for="new-word">Nueva palabra</label>
              <input
                id="new-word"
                v-model.trim="newWord"
                class="input"
                placeholder="Añadir palabra..."
                autocomplete="off"
                spellcheck="false"
              />
            </div>
            <button class="btn btn-primary btn-base" type="submit" :disabled="!canAddWord">
              Añadir
            </button>
            <button
              type="button"
              class="btn btn-outline btn-base"
              :disabled="customWords.length === 0"
              @click="exportWords"
            >
              Exportar
            </button>
            <button type="button" class="btn btn-ghost btn-base" @click="showBulk = true">
              Importar lote
            </button>
          </form>

          <div
            class="mt-4 border border-neutral-200 dark:border-neutral-700 rounded-md divide-y divide-neutral-200 dark:divide-neutral-700 max-h-56 overflow-auto u-scroll-thin bg-white dark:bg-neutral-800"
            v-if="customWords.length"
          >
            <div
              v-for="w in customWords"
              :key="w"
              class="flex items-center justify-between px-3 py-2 text-sm"
            >
              <span class="truncate">{{ w }}</span>
              <button
                class="btn-icon h-7 w-7 text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
                :aria-label="`Eliminar palabra ${w}`"
                @click="removeCustomWord(w)"
              >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M6 18 18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>
          <p
            v-else
            class="text-[12px] text-neutral-500 dark:text-neutral-400 border border-dashed rounded-md px-4 py-6 text-center"
          >
            Aún no has añadido palabras.
          </p>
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

      <!-- Columna derecha -->
      <aside class="space-y-8">
        <section class="card-elevated p-5 space-y-4">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Información
          </h2>
          <ul
            class="list-disc list-inside space-y-1 text-[13px] text-neutral-600 dark:text-neutral-400"
          >
            <li>Los diccionarios seleccionados se aplican a campos de texto editables.</li>
            <li>La detección automática puede aumentar el uso de CPU en textos muy largos.</li>
            <li>El diccionario personal sólo se guarda localmente (demo).</li>
            <li>Puedes exportar / importar tu diccionario personal.</li>
          </ul>
          <div class="mt-3 text-[12px] grid grid-cols-2 gap-4">
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Diccionarios activos</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ activeDictionaryCodes.length }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">
                Palabras personalizadas
              </p>
              <p class="text-neutral-500 dark:text-neutral-400">{{ customWords.length }}</p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Estado</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ enabled ? 'Activo' : 'Inactivo' }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Detección</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ autoDetect ? 'Automática' : 'Manual' }}
              </p>
            </div>
          </div>
        </section>

        <section class="card-elevated p-5 space-y-4">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Consejos
          </h2>
          <p class="text-[13px] leading-relaxed text-neutral-600 dark:text-neutral-400">
            Mantén la lista de diccionarios lo más reducida posible para mejorar rendimiento y
            precisión. Usa la detección automática sólo si trabajas con textos multi‑idioma con
            frecuencia.
          </p>
          <p class="text-[13px] leading-relaxed text-neutral-600 dark:text-neutral-400">
            El subrayado ondulado ayuda a diferenciar errores ortográficos de otros tipos de marcas.
          </p>
        </section>
      </aside>
    </div>

    <!-- Diálogo importación masiva -->
    <transition name="fade">
      <div
        v-if="showBulk"
        class="fixed inset-0 z-50 flex items-center justify-center p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Importar palabras"
        @keydown.escape="showBulk = false"
      >
        <div
          class="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
          @click="showBulk = false"
        ></div>
        <div
          class="relative w-full max-w-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-md p-6 space-y-4"
        >
          <h2 class="text-lg font-semibold">Importar lote de palabras</h2>
          <p class="text-sm text-neutral-500 dark:text-neutral-400">
            Pega una lista de palabras (una por línea). Repetidas o vacías se omitirán.
          </p>
          <textarea
            v-model="bulkText"
            rows="8"
            class="input resize-none !h-auto font-mono text-[13px]"
            placeholder="palabra1
palabra2
palabra3"
          ></textarea>
          <div class="flex justify-between items-center flex-wrap gap-3 text-[12px]">
            <p class="text-neutral-500 dark:text-neutral-400">
              Detectadas: {{ bulkCandidateCount }} nuevas.
            </p>
            <div class="flex gap-2">
              <button class="btn btn-ghost btn-base" type="button" @click="showBulk = false">
                Cancelar
              </button>
              <button
                class="btn btn-primary btn-base"
                type="button"
                :disabled="bulkCandidateCount === 0"
                @click="importBulk"
              >
                Importar
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'

interface Dictionary {
  code: string
  label: string
  variant?: string
  regional?: boolean
  base?: string
}

/* Fuente simulada de diccionarios */
const allDictionaries: Dictionary[] = [
  { code: 'es', label: 'Español', base: 'es' },
  { code: 'es-MX', label: 'Español (México)', variant: 'MX', regional: true, base: 'es' },
  { code: 'es-AR', label: 'Español (Argentina)', variant: 'AR', regional: true, base: 'es' },
  { code: 'en', label: 'Inglés', base: 'en' },
  { code: 'en-GB', label: 'Inglés (Reino Unido)', variant: 'GB', regional: true, base: 'en' },
  { code: 'en-US', label: 'Inglés (Estados Unidos)', variant: 'US', regional: true, base: 'en' },
  { code: 'fr', label: 'Francés', base: 'fr' },
  { code: 'de', label: 'Alemán', base: 'de' },
  { code: 'it', label: 'Italiano', base: 'it' },
  { code: 'pt', label: 'Portugués', base: 'pt' },
  { code: 'pt-BR', label: 'Portugués (Brasil)', variant: 'BR', regional: true, base: 'pt' },
  { code: 'pt-PT', label: 'Portugués (Portugal)', variant: 'PT', regional: true, base: 'pt' },
  { code: 'ca', label: 'Catalán', base: 'ca' },
  { code: 'gl', label: 'Gallego', base: 'gl' },
  { code: 'eu', label: 'Euskera', base: 'eu' },
  { code: 'ru', label: 'Ruso', base: 'ru' },
  { code: 'zh', label: 'Chino', base: 'zh' },
  { code: 'ja', label: 'Japonés', base: 'ja' },
]

const enabled = ref(true)
const autoDetect = ref(true)
const underlineStyle = ref<'wavy' | 'solid'>('wavy')

const filterRegional = ref(false)
const dictSearch = ref('')
const activeDictionaryCodes = ref<string[]>(['es', 'en'])
const originalSnapshot = ref<string[]>([...activeDictionaryCodes.value])

/* Diccionario personal */
const customWords = ref<string[]>(['frontend', 'TypeScript'])
const originalCustomWords = ref<string[]>([...customWords.value])
const newWord = ref('')
const showBulk = ref(false)
const bulkText = ref('')
const saving = ref(false)
const savedAt = ref<Date | null>(null)

/* Computed y helpers */
const underlineStyleLabel = computed(() => (underlineStyle.value === 'wavy' ? 'Ondulado' : 'Sólido'))

const visibleDictionaries = computed(() => {
  const q = dictSearch.value.trim().toLowerCase()
  return allDictionaries.filter((d) => {
    if (!filterRegional.value && d.regional) return false
    if (!q) return true
    return d.label.toLowerCase().includes(q) || d.code.toLowerCase().includes(q) || (d.variant && d.variant.toLowerCase().includes(q))
  })
})

function isDictionaryActive(code: string) {
  return activeDictionaryCodes.value.includes(code)
}

function toggleDictionary(code: string) {
  if (!enabled.value) return
  if (isDictionaryActive(code)) {
    activeDictionaryCodes.value = activeDictionaryCodes.value.filter((c) => c !== code)
  } else {
    activeDictionaryCodes.value.push(code)
  }
}

function enableAllVisible() {
  const current = new Set(activeDictionaryCodes.value)
  for (const d of visibleDictionaries.value) {
    current.add(d.code)
  }
  activeDictionaryCodes.value = Array.from(current)
}

function disableAll() {
  activeDictionaryCodes.value = []
}

/* Diccionario personal */
const canAddWord = computed(
  () => newWord.value.length > 1 && /^[\p{L}\p{M}-]+$/u.test(newWord.value) && !customWords.value.includes(newWord.value)
)

function addCustomWord() {
  if (!canAddWord.value) return
  customWords.value.push(newWord.value)
  newWord.value = ''
}

function removeCustomWord(word: string) {
  customWords.value = customWords.value.filter((w) => w !== word)
}

function exportWords() {
  const blob = new Blob([customWords.value.join('\n')], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'diccionario-personal.txt'
  a.click()
  URL.revokeObjectURL(url)
}

/* Importación masiva */
const bulkCandidateCount = computed(() => {
  const list = normalizeBulkWords().filter((w) => !customWords.value.includes(w))
  return list.length
})

function normalizeBulkWords(): string[] {
  return bulkText.value
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 1)
    .filter((l) => /^[\p{L}\p{M}-]+$/u.test(l))
    .slice(0, 500) // límite de seguridad
}

function importBulk() {
  const list = normalizeBulkWords().filter((w) => !customWords.value.includes(w))
  if (list.length) {
    customWords.value = [...customWords.value, ...list]
  }
  bulkText.value = ''
  showBulk.value = false
}

/* Guardado simulado */
const hasChanges = computed(() => {
  if (originalSnapshot.value.length !== activeDictionaryCodes.value.length) return true
  const diff1 = originalSnapshot.value.slice().sort().join(',')
  const diff2 = activeDictionaryCodes.value.slice().sort().join(',')
  if (diff1 !== diff2) return true

  if (originalCustomWords.value.length !== customWords.value.length) return true
  const c1 = originalCustomWords.value.slice().sort().join(',')
  const c2 = customWords.value.slice().sort().join(',')
  if (c1 !== c2) return true

  return false
})

async function save() {
  saving.value = true
  await new Promise((r) => setTimeout(r, 800))
  originalSnapshot.value = [...activeDictionaryCodes.value]
  originalCustomWords.value = [...customWords.value]
  saving.value = false
  savedAt.value = new Date()
}

function resetChanges() {
  activeDictionaryCodes.value = [...originalSnapshot.value]
  customWords.value = [...originalCustomWords.value]
}

const savedAtRelative = computed(() => {
  if (!savedAt.value) return ''
  const diff = Date.now() - savedAt.value.getTime()
  if (diff < 60_000) return 'hace unos segundos'
  if (diff < 3_600_000) return `hace ${Math.floor(diff / 60_000)} min`
  return savedAt.value.toLocaleTimeString()
})

/* Observa: si se desactiva la corrección, desactivamos también autoDetect para coherencia */
watch(enabled, (val) => {
  if (!val) {
    autoDetect.value = false
  } else {
    autoDetect.value = true
  }
})
</script>

<style scoped>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
</style>
