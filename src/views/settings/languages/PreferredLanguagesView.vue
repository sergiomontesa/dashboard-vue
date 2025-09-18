<template>
  <div class="p-8 max-w-5xl">
    <header class="mb-8">
      <h1 class="text-2xl font-semibold tracking-tight mb-2">Idiomas preferidos</h1>
      <p class="text-neutral-600 dark:text-neutral-300 max-w-2xl text-sm leading-relaxed">
        Esta lista determina el orden de preferencia para mostrar el contenido web y sugerir
        traducciones. El primer idioma disponible se usará como idioma principal para las páginas
        compatibles.
      </p>
    </header>

    <!-- Panel principal -->
    <div class="grid gap-10 md:grid-cols-[1fr_320px]">
      <!-- Columna izquierda: listado y gestión -->
      <section aria-labelledby="preferred-languages-heading">
        <h2 id="preferred-languages-heading" class="sr-only">Lista de idiomas preferidos</h2>

        <!-- Lista reorderable -->
        <ol class="space-y-2" ref="listRef">
          <li
            v-for="(lang, index) in preferredLanguages"
            :key="lang.code"
            class="group relative bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-md flex items-center gap-3 px-4 py-3 shadow-sm"
            :aria-label="`Idioma ${lang.label}`"
            :data-active="index === 0"
          >
            <!-- Handle reorder -->
            <button
              class="cursor-grab active:cursor-grabbing text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors"
              :aria-label="`Arrastrar para reordenar ${lang.label}`"
              @keydown.prevent.stop="onHandleKey($event, index)"
              @focus="focusedIndex = index"
              @blur="focusedIndex = null"
            >
              <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  d="M7 4.75A1.75 1.75 0 1 1 3.5 4.75 1.75 1.75 0 0 1 7 4.75Zm9.25 0A1.75 1.75 0 1 1 12.5 4.75 1.75 1.75 0 0 1 16.25 4.75ZM7 10a1.75 1.75 0 1 1-3.5 0A1.75 1.75 0 0 1 7 10Zm9.25 0A1.75 1.75 0 1 1 12.5 10a1.75 1.75 0 0 1 4.75 0ZM7 15.25A1.75 1.75 0 1 1 3.5 15.25 1.75 1.75 0 0 1 7 15.25Zm9.25 0A1.75 1.75 0 1 1 12.5 15.25a1.75 1.75 0 0 1 4.75 0Z"
                />
              </svg>
            </button>

            <div class="flex-1 min-w-0">
              <p class="font-medium text-sm leading-snug">
                {{ lang.label }}
                <span
                  v-if="index === 0"
                  class="ml-2 inline-block text-[10px] font-semibold tracking-wide rounded-full px-2 py-0.5 bg-blue-600 text-white"
                >
                  Principal
                </span>
              </p>
              <p
                class="text-[11px] text-neutral-500 dark:text-neutral-400 truncate"
                :title="lang.nativeName || lang.label"
              >
                {{ lang.nativeName || '—' }}
              </p>
            </div>

            <div class="flex items-center gap-1">
              <button
                class="btn-icon h-8 w-8 text-neutral-400 hover:text-neutral-600 dark:text-neutral-500 dark:hover:text-neutral-300"
                :disabled="index === 0"
                :aria-label="`Mover ${lang.label} arriba`"
                @click="moveItem(index, -1)"
              >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="m6 15 6-6 6 6"
                  />
                </svg>
              </button>
              <button
                class="btn-icon h-8 w-8 text-neutral-400 hover:text-neutral-600 dark:text-neutral-500 dark:hover:text-neutral-300"
                :disabled="index === preferredLanguages.length - 1"
                :aria-label="`Mover ${lang.label} abajo`"
                @click="moveItem(index, +1)"
              >
                <svg
                  class="h-4 w-4 rotate-180"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="m6 15 6-6 6 6"
                  />
                </svg>
              </button>
              <button
                class="btn-icon h-8 w-8 text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
                :aria-label="`Eliminar ${lang.label}`"
                @click="removeLanguage(lang.code)"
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
          </li>
        </ol>

        <div
          v-if="!preferredLanguages.length"
          class="mt-6 p-6 border border-dashed rounded-md text-center text-sm text-neutral-500 dark:text-neutral-400"
        >
          No has añadido ningún idioma todavía.
        </div>

        <div class="mt-8 flex flex-wrap gap-3">
          <button
            class="btn btn-outline btn-base"
            @click="openAdd = true"
            aria-haspopup="dialog"
            aria-controls="dialog-add-language"
          >
            Añadir idioma
          </button>
          <button class="btn btn-ghost btn-base" @click="restoreDefaults">Restablecer</button>
          <button class="btn btn-soft btn-base" @click="save" :disabled="saving">
            <span v-if="!saving">Guardar</span>
            <span v-else class="inline-flex items-center gap-1">
              <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle
                  class="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-width="4"
                ></circle>
                <path
                  class="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4Z"
                ></path>
              </svg>
              Guardando…
            </span>
          </button>
          <p v-if="savedAt" class="text-[12px] text-neutral-500 dark:text-neutral-400 self-center">
            Guardado {{ savedAtRelative }}
          </p>
        </div>
      </section>

      <!-- Columna derecha: buscador y añadir idiomas -->
      <aside class="space-y-8">
        <section class="card-elevated p-5" aria-labelledby="add-language-panel">
          <h2
            id="add-language-panel"
            class="text-sm font-semibold mb-3 tracking-wide text-neutral-600 dark:text-neutral-300"
          >
            Añadir idioma
          </h2>
          <div class="space-y-4">
            <div>
              <label for="language-search" class="sr-only">Buscar idioma</label>
              <input
                id="language-search"
                v-model="search"
                type="text"
                class="input"
                placeholder="Buscar (ej. español, english)…"
                autocomplete="off"
                spellcheck="false"
              />
            </div>
            <div
              class="max-h-60 overflow-auto u-scroll-thin border border-neutral-200 dark:border-neutral-700 rounded-md divide-y divide-neutral-200 dark:divide-neutral-700 bg-white dark:bg-neutral-800"
              aria-label="Resultados de idiomas disponibles"
              role="listbox"
            >
              <button
                v-for="lang in filteredAvailable"
                :key="lang.code"
                class="w-full text-left px-3 py-2 flex items-center gap-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-700/60 transition-colors"
                @click="addLanguage(lang)"
                :disabled="isAlreadyPreferred(lang.code)"
                :aria-disabled="isAlreadyPreferred(lang.code)"
                role="option"
              >
                <span
                  class="w-1.5 h-1.5 rounded-full"
                  :class="
                    isAlreadyPreferred(lang.code)
                      ? 'bg-blue-500'
                      : 'bg-neutral-300 dark:bg-neutral-600'
                  "
                ></span>
                <span class="flex-1 truncate">
                  {{ lang.label }}
                  <span
                    v-if="lang.nativeName && lang.nativeName !== lang.label"
                    class="text-[11px] text-neutral-400 ml-1"
                  >
                    ({{ lang.nativeName }})
                  </span>
                </span>
                <span
                  v-if="isAlreadyPreferred(lang.code)"
                  class="text-[11px] text-blue-600 dark:text-blue-400 font-medium"
                >
                  Añadido
                </span>
              </button>
              <div
                v-if="!filteredAvailable.length"
                class="px-3 py-6 text-sm text-neutral-500 dark:text-neutral-400 text-center"
              >
                Sin coincidencias.
              </div>
            </div>
          </div>
        </section>

        <section class="p-5 card-elevated space-y-4" aria-labelledby="help-tips">
          <h2
            id="help-tips"
            class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300"
          >
            Cómo funciona
          </h2>
          <ul
            class="list-disc list-inside space-y-1 text-[13px] text-neutral-600 dark:text-neutral-400"
          >
            <li>El primer idioma disponible se intentará usar para mostrar contenido.</li>
            <li>El orden se respeta en la negociación de idioma (HTTP / HTML lang).</li>
            <li>
              Puedes reordenar con los botones de flechas o atajos (↑ y ↓) con el foco sobre el
              control de arrastre.
            </li>
            <li>
              No se modifican todavía preferencias del navegador real (esta es una demo local).
            </li>
          </ul>
        </section>
      </aside>
    </div>

    <!-- Diálogo (opcional simplificado) -->
    <transition name="fade">
      <div
        v-if="openAdd"
        id="dialog-add-language"
        role="dialog"
        aria-modal="true"
        class="fixed inset-0 z-50 flex items-center justify-center p-6"
        @keydown.escape="openAdd = false"
      >
        <div
          class="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
          @click="openAdd = false"
        ></div>
        <div
          class="relative w-full max-w-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-md p-6"
        >
          <h2 class="text-lg font-semibold mb-1">Añadir idiomas</h2>
          <p class="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
            Busca y selecciona uno o varios idiomas para agregarlos a tu lista.
          </p>
          <div class="mb-4">
            <input
              v-model="searchDialog"
              type="text"
              class="input"
              placeholder="Buscar idioma..."
              @keydown.stop
            />
          </div>
          <div
            class="max-h-64 overflow-auto u-scroll-thin rounded-md border border-neutral-200 dark:border-neutral-700 divide-y divide-neutral-200 dark:divide-neutral-700"
          >
            <button
              v-for="lang in dialogFiltered"
              :key="lang.code"
              class="w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-700/60 transition-colors"
              :disabled="isAlreadyPreferred(lang.code)"
              @click="addLanguage(lang)"
            >
              <span class="truncate">{{ lang.label }}</span>
              <span
                v-if="isAlreadyPreferred(lang.code)"
                class="text-[11px] font-medium text-blue-600 dark:text-blue-400"
              >
                Añadido
              </span>
            </button>
            <div
              v-if="!dialogFiltered.length"
              class="px-3 py-8 text-center text-sm text-neutral-500 dark:text-neutral-400"
            >
              Sin resultados.
            </div>
          </div>
          <div class="mt-5 flex justify-end gap-3">
            <button class="btn btn-ghost btn-base" @click="openAdd = false">Cerrar</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

interface Language {
  code: string;
  label: string;
  nativeName?: string;
}

const allLanguages: Language[] = [
  { code: 'es', label: 'Español', nativeName: 'Español' },
  { code: 'en', label: 'Inglés', nativeName: 'English' },
  { code: 'fr', label: 'Francés', nativeName: 'Français' },
  { code: 'de', label: 'Alemán', nativeName: 'Deutsch' },
  { code: 'pt', label: 'Portugués', nativeName: 'Português' },
  { code: 'it', label: 'Italiano', nativeName: 'Italiano' },
  { code: 'ca', label: 'Catalán', nativeName: 'Català' },
  { code: 'gl', label: 'Gallego', nativeName: 'Galego' },
  { code: 'eu', label: 'Euskera', nativeName: 'Euskara' },
  { code: 'zh', label: 'Chino', nativeName: '中文' },
  { code: 'ja', label: 'Japonés', nativeName: '日本語' },
  { code: 'ru', label: 'Ruso', nativeName: 'Русский' },
  { code: 'ar', label: 'Árabe', nativeName: 'العربية' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी' },
];

const preferredLanguages = ref<Language[]>([
  { code: 'es', label: 'Español', nativeName: 'Español' },
  { code: 'en', label: 'Inglés', nativeName: 'English' },
]);

const search = ref('');
const searchDialog = ref('');
const openAdd = ref(false);

const focusedIndex = ref<number | null>(null);
const saving = ref(false);
const savedAt = ref<Date | null>(null);

const filteredAvailable = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) {
    return allLanguages.filter((l) => !preferredLanguages.value.some((p) => p.code === l.code));
  }
  return allLanguages.filter(
    (l) =>
      !preferredLanguages.value.some((p) => p.code === l.code) &&
      (l.label.toLowerCase().includes(q) ||
        l.nativeName?.toLowerCase().includes(q) ||
        l.code.startsWith(q)),
  );
});

const dialogFiltered = computed(() => {
  const q = searchDialog.value.trim().toLowerCase();
  if (!q) return allLanguages;
  return allLanguages.filter(
    (l) =>
      l.label.toLowerCase().includes(q) ||
      l.nativeName?.toLowerCase().includes(q) ||
      l.code.toLowerCase().includes(q),
  );
});

function isAlreadyPreferred(code: string) {
  return preferredLanguages.value.some((l) => l.code === code);
}

function addLanguage(lang: Language) {
  if (isAlreadyPreferred(lang.code)) return;
  preferredLanguages.value.push(lang);
}

function removeLanguage(code: string) {
  preferredLanguages.value = preferredLanguages.value.filter((l) => l.code !== code);
}

function moveItem(index: number, delta: number) {
  const target = index + delta;
  if (target < 0 || target >= preferredLanguages.value.length) return;
  const arr = [...preferredLanguages.value];
  const [item] = arr.splice(index, 1);
  if (item) {
    arr.splice(target, 0, item);
    preferredLanguages.value = arr;
    focusedIndex.value = target;
  }
}

function restoreDefaults() {
  preferredLanguages.value = [
    { code: 'es', label: 'Español', nativeName: 'Español' },
    { code: 'en', label: 'Inglés', nativeName: 'English' },
  ];
}

async function save() {
  saving.value = true;
  // Simulamos persistencia
  await new Promise((r) => setTimeout(r, 800));
  saving.value = false;
  savedAt.value = new Date();
}

const savedAtRelative = computed(() => {
  if (!savedAt.value) return '';
  const diff = Date.now() - savedAt.value.getTime();
  if (diff < 60_000) return 'hace unos segundos';
  if (diff < 3_600_000) return `hace ${Math.floor(diff / 60_000)} min`;
  return savedAt.value.toLocaleTimeString();
});

/**
 * Accesibilidad / Reorden con teclado:
 * - Con foco en el "handle" (el botón con los puntos) usar Alt+ArrowUp / Alt+ArrowDown
 * - O simplemente ArrowUp / ArrowDown (decisión de UX local)
 */
function onHandleKey(e: KeyboardEvent, index: number) {
  if (e.key === 'ArrowUp') {
    moveItem(index, -1);
  } else if (e.key === 'ArrowDown') {
    moveItem(index, +1);
  }
}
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
