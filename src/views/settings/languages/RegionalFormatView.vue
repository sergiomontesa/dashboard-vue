<template>
  <div class="p-8 max-w-6xl">
    <!-- Header -->
    <header class="mb-8">
      <h1 class="text-2xl font-semibold tracking-tight mb-2">Formato regional</h1>
      <p class="text-neutral-600 dark:text-neutral-300 max-w-3xl text-sm leading-relaxed">
        Ajusta los formatos de fecha, hora, número, moneda y otras convenciones regionales usadas
        para mostrar información dentro de la aplicación. (Esta vista es una simulación local, sin
        persistencia real en el navegador).
      </p>
    </header>

    <div class="grid gap-10 xl:grid-cols-[1fr_360px]">
      <!-- Columna izquierda -->
      <section class="space-y-10">
        <!-- Bloque: Locale base -->
        <div class="card-elevated p-6 space-y-6">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Idioma y localidad principal
          </h2>

          <div class="grid md:grid-cols-2 gap-6">
            <div class="space-y-2">
              <label for="base-locale" class="text-sm font-medium">Localidad base</label>
              <select id="base-locale" v-model="baseLocale" class="select h-10">
                <option v-for="loc in availableLocales" :key="loc.code" :value="loc.code">
                  {{ loc.label }}
                </option>
              </select>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                Controla convenciones por defecto (fecha, números, moneda base).
              </p>
            </div>

            <div class="space-y-2">
              <label for="fallback-locale" class="text-sm font-medium">Localidad secundaria</label>
              <select id="fallback-locale" v-model="fallbackLocale" class="select h-10">
                <option value="">(Ninguna)</option>
                <option
                  v-for="loc in availableLocales"
                  :key="loc.code"
                  :value="loc.code"
                  :disabled="loc.code === baseLocale"
                >
                  {{ loc.label }}
                </option>
              </select>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                Se usará cuando el recurso no exista en la localidad principal.
              </p>
            </div>
          </div>

          <div class="grid md:grid-cols-3 gap-6 pt-2">
            <div class="space-y-2">
              <label class="text-sm font-medium" for="currency-select">Moneda preferida</label>
              <select id="currency-select" v-model="currency" class="select h-10">
                <option v-for="c in currencies" :key="c.code" :value="c.code">
                  {{ c.code }} – {{ c.name }}
                </option>
              </select>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                Se emplea para formatear importes por defecto.
              </p>
            </div>

            <div class="space-y-2">
              <label class="text-sm font-medium" for="measurement-system">
                Sistema de unidades
              </label>
              <select id="measurement-system" v-model="measurementSystem" class="select h-10">
                <option value="metric">Métrico (SI)</option>
                <option value="imperial">Imperial</option>
                <option value="auto">Automático</option>
              </select>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                Afecta a la visualización de distancias, masas y temperaturas.
              </p>
            </div>

            <div class="space-y-2">
              <label class="text-sm font-medium" for="week-start">Primer día de la semana</label>
              <select id="week-start" v-model="weekStartsOn" class="select h-10">
                <option value="1">Lunes</option>
                <option value="0">Domingo</option>
                <option value="6">Sábado</option>
              </select>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                Usado en calendarios y selectores de fecha.
              </p>
            </div>
          </div>
        </div>

        <!-- Bloque: Formatos de fecha y hora -->
        <div class="card-elevated p-6 space-y-6">
          <div class="flex items-start justify-between gap-4 flex-wrap">
            <div class="space-y-1">
              <h2
                class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300"
              >
                Formatos de fecha / hora
              </h2>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                Ajusta las convenciones para mostrar fechas, horas y duraciones.
              </p>
            </div>
            <div class="flex gap-2">
              <button
                class="btn btn-ghost btn-xs"
                :disabled="!customDateFmt || customDateFmt === defaultDateFmt"
                @click="customDateFmt = defaultDateFmt"
              >
                Restablecer fecha
              </button>
              <button
                class="btn btn-ghost btn-xs"
                :disabled="!customTimeFmt || customTimeFmt === defaultTimeFmt"
                @click="customTimeFmt = defaultTimeFmt"
              >
                Restablecer hora
              </button>
            </div>
          </div>

          <div class="grid md:grid-cols-2 gap-6">
            <div class="space-y-2">
              <label for="date-format" class="text-sm font-medium">Formato de fecha</label>
              <input
                id="date-format"
                v-model="customDateFmt"
                type="text"
                class="input font-mono text-[13px]"
                placeholder="Ej. yyyy-MM-dd"
                spellcheck="false"
                autocomplete="off"
              />
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                Tokens basados en
                <code class="font-mono">Intl</code>
                simplificados (demo). Ej:
                <code>dd/MM/yyyy</code>
                .
              </p>
              <div class="mt-1 text-[12px]">
                <span class="text-neutral-500 dark:text-neutral-400">Ejemplo:&nbsp;</span>
                <span class="font-medium text-neutral-700 dark:text-neutral-200">
                  {{ simulatedDateExample }}
                </span>
              </div>
            </div>

            <div class="space-y-2">
              <label for="time-format" class="text-sm font-medium">Formato de hora</label>
              <input
                id="time-format"
                v-model="customTimeFmt"
                type="text"
                class="input font-mono text-[13px]"
                placeholder="Ej. HH:mm:ss"
                spellcheck="false"
                autocomplete="off"
              />
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                Usa 24h (HH) o 12h (hh + a). Ej:
                <code>HH:mm</code>
                ,
                <code>hh:mm a</code>
                .
              </p>
              <div class="mt-1 text-[12px]">
                <span class="text-neutral-500 dark:text-neutral-400">Ejemplo:&nbsp;</span>
                <span class="font-medium text-neutral-700 dark:text-neutral-200">
                  {{ simulatedTimeExample }}
                </span>
              </div>
            </div>
          </div>

          <div class="grid md:grid-cols-3 gap-6 pt-3">
            <div class="flex items-center gap-4">
              <ToggleSwitch
                v-model="use24h"
                aria-label="Formato 24 horas"
                label-on="24h activo"
                label-off="24h inactivo"
              />
              <div>
                <p class="text-sm font-medium">Formato 24 horas</p>
                <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  {{ use24h ? 'Se usa HH:mm.' : 'Se usa h:mm a.' }}
                </p>
              </div>
            </div>
            <div class="flex items-center gap-4">
              <ToggleSwitch
                v-model="relativeDates"
                aria-label="Fechas relativas"
                label-on="Relativas ON"
                label-off="Relativas OFF"
              />
              <div>
                <p class="text-sm font-medium">Fechas relativas</p>
                <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Mostrar "hoy", "ayer" para rangos cortos.
                </p>
              </div>
            </div>
            <div class="flex items-center gap-4">
              <ToggleSwitch
                v-model="padWeekNumbers"
                aria-label="Número de semana con cero inicial"
                label-on="2 dígitos"
                label-off="Normal"
              />
              <div>
                <p class="text-sm font-medium">Número de semana 2 dígitos</p>
                <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Aplica ceros iniciales (01, 02…).
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- Bloque: Formato numérico -->
        <div class="card-elevated p-6 space-y-6">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Números y cantidades
          </h2>

          <div class="grid md:grid-cols-2 gap-6">
            <div class="space-y-2">
              <label class="text-sm font-medium" for="decimal-separator">Separador decimal</label>
              <select id="decimal-separator" v-model="decimalSeparator" class="select h-10">
                <option value="auto">Automático (locale)</option>
                <option value=".">Punto (.)</option>
                <option value=",">Coma (,)</option>
              </select>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                Cómo se muestran los decimales.
              </p>
            </div>

            <div class="space-y-2">
              <label class="text-sm font-medium" for="group-separator">Separador de miles</label>
              <select id="group-separator" v-model="groupSeparator" class="select h-10">
                <option value="auto">Automático (locale)</option>
                <option value=".">Punto (.)</option>
                <option value=",">Coma (,)</option>
                <option value=" ">Espacio</option>
                <option value="'">Apóstrofe (')</option>
              </select>
              <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                Cómo se agrupan los miles.
              </p>
            </div>
          </div>

          <div class="grid md:grid-cols-3 gap-6 pt-3">
            <div class="flex items-center gap-4">
              <ToggleSwitch
                v-model="compactThousands"
                aria-label="Formato compacto de miles"
                label-on="Compacto"
                label-off="Normal"
              />
              <div>
                <p class="text-sm font-medium">Formato compacto</p>
                <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  1.300 → 1,3K (según idioma).
                </p>
              </div>
            </div>
            <div class="flex items-center gap-4">
              <ToggleSwitch
                v-model="showTrailingZeros"
                aria-label="Forzar siempre 2 decimales"
                label-on="2 decimales"
                label-off="Automático"
              />
              <div>
                <p class="text-sm font-medium">Forzar decimales</p>
                <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Mostrar siempre 2 decimales.
                </p>
              </div>
            </div>
            <div class="flex items-center gap-4">
              <ToggleSwitch
                v-model="abbreviateCurrency"
                aria-label="Símbolo de moneda abreviado"
                label-on="Abreviado"
                label-off="Completo"
              />
              <div>
                <p class="text-sm font-medium">Moneda abreviada</p>
                <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Ej: USD → US$, Euro → € (si procede).
                </p>
              </div>
            </div>
          </div>

          <div class="pt-4 border-t border-neutral-200 dark:border-neutral-700">
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400 mb-2">
              Ejemplos de formato:
            </p>
            <ul class="text-[13px] grid md:grid-cols-2 gap-y-2">
              <li>
                <span class="text-neutral-500 dark:text-neutral-400 mr-1">Número:</span>
                <span class="font-medium text-neutral-700 dark:text-neutral-200">
                  {{ exampleNumberFormatted }}
                </span>
              </li>
              <li>
                <span class="text-neutral-500 dark:text-neutral-400 mr-1">Cantidad grande:</span>
                <span class="font-medium text-neutral-700 dark:text-neutral-200">
                  {{ exampleBigNumberFormatted }}
                </span>
              </li>
              <li>
                <span class="text-neutral-500 dark:text-neutral-400 mr-1">Moneda:</span>
                <span class="font-medium text-neutral-700 dark:text-neutral-200">
                  {{ exampleCurrencyFormatted }}
                </span>
              </li>
              <li>
                <span class="text-neutral-500 dark:text-neutral-400 mr-1">Moneda grande:</span>
                <span class="font-medium text-neutral-700 dark:text-neutral-200">
                  {{ exampleBigCurrencyFormatted }}
                </span>
              </li>
            </ul>
          </div>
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
            Resumen
          </h2>
          <div class="text-[13px] grid grid-cols-2 gap-4">
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Locale base</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ baseLocale }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Locale fallback</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ fallbackLocale || '—' }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Moneda</p>
              <p class="text-neutral-500 dark:text-neutral-400">{{ currency }}</p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Sistema</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ measurementSystemLabel }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Formato 24h</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ use24h ? 'Sí' : 'No' }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Relativas</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ relativeDates ? 'Sí' : 'No' }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">Miles compacto</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ compactThousands ? 'Sí' : 'No' }}
              </p>
            </div>
            <div>
              <p class="font-medium text-neutral-700 dark:text-neutral-200">2 decimales</p>
              <p class="text-neutral-500 dark:text-neutral-400">
                {{ showTrailingZeros ? 'Siempre' : 'Auto' }}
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
            <li>Usa una localidad base coherente con la mayoría de tus usuarios.</li>
            <li>Establece un fallback para evitar cadenas sin traducir.</li>
            <li>Minimiza formatos extremadamente personalizados: complica la lectura.</li>
            <li>El formato compacto es útil en dashboards con poco espacio.</li>
          </ul>
          <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
            Los cambios aquí no afectan a la configuración global del navegador; sólo a esta
            aplicación.
          </p>
        </section>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

interface LocaleOption {
  code: string;
  label: string;
}

interface CurrencyOption {
  code: string;
  name: string;
}

const availableLocales: LocaleOption[] = [
  { code: 'es-ES', label: 'Español (España)' },
  { code: 'es-MX', label: 'Español (México)' },
  { code: 'en-US', label: 'Inglés (EE.UU.)' },
  { code: 'en-GB', label: 'Inglés (Reino Unido)' },
  { code: 'fr-FR', label: 'Francés (Francia)' },
  { code: 'de-DE', label: 'Alemán (Alemania)' },
  { code: 'pt-PT', label: 'Portugués (Portugal)' },
  { code: 'pt-BR', label: 'Portugués (Brasil)' },
  { code: 'it-IT', label: 'Italiano (Italia)' },
];

const currencies: CurrencyOption[] = [
  { code: 'EUR', name: 'Euro' },
  { code: 'USD', name: 'Dólar estadounidense' },
  { code: 'GBP', name: 'Libra esterlina' },
  { code: 'MXN', name: 'Peso mexicano' },
  { code: 'BRL', name: 'Real brasileño' },
  { code: 'JPY', name: 'Yen japonés' },
];

const baseLocale = ref<string>('es-ES');
const fallbackLocale = ref<string>('');
const currency = ref<string>('EUR');
const measurementSystem = ref<'metric' | 'imperial' | 'auto'>('metric');
const weekStartsOn = ref<'0' | '1' | '6'>('1');

const defaultDateFmt = 'dd/MM/yyyy';
const defaultTimeFmt = 'HH:mm';
const customDateFmt = ref<string>(defaultDateFmt);
const customTimeFmt = ref<string>(defaultTimeFmt);

const use24h = ref(true);
const relativeDates = ref(true);
const padWeekNumbers = ref(false);

const decimalSeparator = ref<'auto' | '.' | ','>('auto');
const groupSeparator = ref<'auto' | '.' | ',' | ' ' | "'">('auto');
const compactThousands = ref(false);
const showTrailingZeros = ref(false);
const abbreviateCurrency = ref(false);

const saving = ref(false);
const savedAt = ref<Date | null>(null);

interface Snapshot {
  baseLocale: string;
  fallbackLocale: string;
  currency: string;
  measurementSystem: string;
  weekStartsOn: string;
  dateFmt: string;
  timeFmt: string;
  use24h: boolean;
  relativeDates: boolean;
  padWeekNumbers: boolean;
  decimalSeparator: string;
  groupSeparator: string;
  compactThousands: boolean;
  showTrailingZeros: boolean;
  abbreviateCurrency: boolean;
}

function buildSnapshot(): Snapshot {
  return {
    baseLocale: baseLocale.value,
    fallbackLocale: fallbackLocale.value,
    currency: currency.value,
    measurementSystem: measurementSystem.value,
    weekStartsOn: weekStartsOn.value,
    dateFmt: customDateFmt.value,
    timeFmt: customTimeFmt.value,
    use24h: use24h.value,
    relativeDates: relativeDates.value,
    padWeekNumbers: padWeekNumbers.value,
    decimalSeparator: decimalSeparator.value,
    groupSeparator: groupSeparator.value,
    compactThousands: compactThousands.value,
    showTrailingZeros: showTrailingZeros.value,
    abbreviateCurrency: abbreviateCurrency.value,
  };
}

const initialSnapshot = ref<Snapshot>(buildSnapshot());

const hasChanges = computed(() => {
  return JSON.stringify(buildSnapshot()) !== JSON.stringify(initialSnapshot.value);
});

const savedAtRelative = computed(() => {
  if (!savedAt.value) return '';
  const diff = Date.now() - savedAt.value.getTime();
  if (diff < 60_000) return 'hace unos segundos';
  if (diff < 3_600_000) return `hace ${Math.floor(diff / 60_000)} min`;
  return savedAt.value.toLocaleTimeString();
});

watch(use24h, (val) => {
  if (val && customTimeFmt.value.includes('hh')) {
    customTimeFmt.value = defaultTimeFmt;
  } else if (!val && !customTimeFmt.value.toLowerCase().includes('a')) {
    customTimeFmt.value = 'hh:mm a';
  }
});

function simulateFormat(fmt: string, type: 'date' | 'time'): string {
  // Simulación básica de tokens (demo)
  const now = new Date('2024-01-23T15:07:45');
  let out = fmt;
  if (type === 'date') {
    out = out
      .replace(/yyyy/g, String(now.getFullYear()))
      .replace(/dd/g, String(now.getDate()).padStart(2, '0'))
      .replace(/MM/g, String(now.getMonth() + 1).padStart(2, '0'));
  } else {
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    if (out.includes('hh')) {
      const h12 = hours % 12 || 12;
      out = out.replace(/hh/g, String(h12).padStart(2, '0'));
    }
    if (out.includes('HH')) {
      out = out.replace(/HH/g, String(hours).padStart(2, '0'));
    }
    out = out.replace(/mm/g, minutes).replace(/ss/g, seconds);
    if (out.includes('a')) {
      out = out.replace(/a/g, hours >= 12 ? 'PM' : 'AM');
    }
  }
  return out;
}

const simulatedDateExample = computed(() =>
  simulateFormat(customDateFmt.value || defaultDateFmt, 'date'),
);
const simulatedTimeExample = computed(() =>
  simulateFormat(customTimeFmt.value || defaultTimeFmt, 'time'),
);

function formatNumber(n: number): string {
  // Usar Intl y luego "forzar" ciertos separadores si se configuran manualmente
  let options: Intl.NumberFormatOptions = {};
  if (showTrailingZeros.value) {
    options.minimumFractionDigits = 2;
    options.maximumFractionDigits = 2;
  } else {
    options.maximumFractionDigits = 2;
  }

  const intl = new Intl.NumberFormat(baseLocale.value, options).format(n);

  if (decimalSeparator.value === 'auto' && groupSeparator.value === 'auto') {
    return intl;
  }

  // Intento heurístico: reemplazar último separador decimal
  let normalized = intl;
  // Simplificación: reemplazamos caracteres sobre un regex global
  if (decimalSeparator.value !== 'auto') {
    normalized = normalized.replace(/([0-9])([,\.])([0-9]{2})$/, (_, a, _sep, b) => {
      return `${a}${decimalSeparator.value}${b}`;
    });
  }
  if (groupSeparator.value !== 'auto') {
    // Reemplazar todos los potenciales group separators (.,', espacio, ,) excepto el decimal final
    // Simplificado: quitar todos los separadores conocidos y aplicar uno nuevo
    const dec =
      decimalSeparator.value === 'auto' ? /[.,]/ : new RegExp(`\\${decimalSeparator.value}`);
    const split = normalized.split(dec);
    const intPart = split[0]?.replace(/[.,'\s]/g, '') || '';
    const withGroups = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, groupSeparator.value);
    normalized =
      split.length > 1
        ? `${withGroups}${decimalSeparator.value === 'auto' ? ',' : decimalSeparator.value}${split[1]}`
        : withGroups;
  }
  return normalized;
}

function formatCurrency(n: number): string {
  const opts: Intl.NumberFormatOptions = {
    style: 'currency',
    currency: currency.value,
    currencyDisplay: abbreviateCurrency.value ? 'narrowSymbol' : 'symbol',
    maximumFractionDigits: showTrailingZeros.value ? 2 : 2,
    minimumFractionDigits: showTrailingZeros.value ? 2 : 0,
  };
  let base = new Intl.NumberFormat(baseLocale.value, opts).format(n);
  if (compactThousands.value && Math.abs(n) >= 1000) {
    const compact = new Intl.NumberFormat(baseLocale.value, {
      notation: 'compact',
      style: 'currency',
      currency: currency.value,
      currencyDisplay: abbreviateCurrency.value ? 'narrowSymbol' : 'symbol',
      maximumFractionDigits: 1,
    }).format(n);
    base = compact;
  }
  // No aplicamos manualmente separadores aquí para no complicar el ejemplo
  return base;
}

const exampleNumberFormatted = computed(() => formatNumber(1234.5));
const exampleBigNumberFormatted = computed(() => {
  const base = compactThousands.value ? 1532000 : 1532000.5;
  return formatNumber(base);
});
const exampleCurrencyFormatted = computed(() => formatCurrency(1234.5));
const exampleBigCurrencyFormatted = computed(() => formatCurrency(2532000.5));

const measurementSystemLabel = computed(() => {
  switch (measurementSystem.value) {
    case 'metric':
      return 'Métrico';
    case 'imperial':
      return 'Imperial';
    default:
      return 'Automático';
  }
});

import ToggleSwitch from '@/components/ui/ToggleSwitch.vue';

async function save() {
  saving.value = true;
  await new Promise((r) => setTimeout(r, 800));
  initialSnapshot.value = buildSnapshot();
  savedAt.value = new Date();
  saving.value = false;
}

function resetChanges() {
  const snap = initialSnapshot.value;
  baseLocale.value = snap.baseLocale;
  fallbackLocale.value = snap.fallbackLocale;
  currency.value = snap.currency;
  measurementSystem.value = snap.measurementSystem as any;
  weekStartsOn.value = snap.weekStartsOn as any;
  customDateFmt.value = snap.dateFmt;
  customTimeFmt.value = snap.timeFmt;
  use24h.value = snap.use24h;
  relativeDates.value = snap.relativeDates;
  padWeekNumbers.value = snap.padWeekNumbers;
  decimalSeparator.value = snap.decimalSeparator as any;
  groupSeparator.value = snap.groupSeparator as any;
  compactThousands.value = snap.compactThousands;
  showTrailingZeros.value = snap.showTrailingZeros;
  abbreviateCurrency.value = snap.abbreviateCurrency;
}
</script>

<style scoped>
@reference tailwindcss;
/* Compact helpers for code tokens inside small paragraphs */

code {
  padding: 0.125rem 0.25rem; /* px-1 py-0.5 */
  border-radius: 0.25rem; /* rounded */
  background: #f5f5f5; /* neutral-100 approx */
  font-size: 11px;
  font-weight: 400;
}
:global(.dark) code {
  background: #404040; /* neutral-700 approx */
}
</style>
