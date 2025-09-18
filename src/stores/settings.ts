import { defineStore } from 'pinia';
import { ref, reactive, computed, watch } from 'vue';

/**
 * Settings Store
 * ---------------------------------------------------------------------------
 * Estado de configuración de la aplicación (preferencias de usuario + feature flags).
 *
 * Objetivos:
 *  - Persistir ajustes del usuario (tema elegido, idioma, layout, densidad, etc.).
 *  - Exponer feature flags leídos desde variables de entorno (VITE_FEATURE_*).
 *  - Permitir toggles locales (p.ej. activar UI experimental) sin necesidad de rebuild.
 *  - Facilitar futura sincronización server-side si existiera un endpoint de preferencias.
 *
 * Notas:
 *  - Las flags compiladas (VARs en build) vienen de import.meta.env.* (prefijo VITE_FEATURE_).
 *  - Los toggles locales se guardan en localStorage y pueden sobreescribir flags si se configura.
 *  - Si deseas integrar con backend, añade acciones fetchRemoteSettings / pushSettings.
 */

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  density: 'comfortable' | 'compact';
  sidebarCollapsed: boolean;
  experimentalUi: boolean;
  dateFormat: 'locale' | 'iso';
}

export interface FeatureFlags {
  auditLog: boolean;
  newDashboard: boolean;
  // Añade otras aquí según .env: e.g. betaMode?: boolean;
  [k: string]: boolean;
}

export interface SettingsState {
  preferences: UserPreferences;
  flags: FeatureFlags;
  loaded: boolean;
  version: number;
}

/* -------------------------------------------------------------------------- */
/* Constantes / utilidades                                                    */
/* -------------------------------------------------------------------------- */

const LS_KEY = 'app:settings:v1';
const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'system',
  language: navigator.language || 'es-ES',
  density: 'comfortable',
  sidebarCollapsed: false,
  experimentalUi: false,
  dateFormat: 'locale',
};

function parseBoolFlag(v: unknown, fallback = false): boolean {
  if (v == null) return fallback;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  const s = String(v).trim().toLowerCase();
  return ['1', 'true', 'yes', 'on', 'enabled'].includes(s) || (fallback && s === '');
}

interface PersistShape {
  preferences: Partial<UserPreferences>;
  overrides?: Partial<Record<string, boolean>>;
  version?: number;
}

function loadPersisted(): PersistShape | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistShape;
  } catch {
    return null;
  }
}

function persist(partial: PersistShape) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(partial));
  } catch {
    /* swallow */
  }
}

function buildEnvFlags(): FeatureFlags {
  // Lee variables de entorno conocidas (añade más si las declaras en env.d.ts)
  const env = (import.meta as any).env ?? {};
  return {
    auditLog: parseBoolFlag(env.VITE_FEATURE_AUDIT_LOG, false),
    newDashboard: parseBoolFlag(env.VITE_FEATURE_NEW_DASHBOARD, true),
  };
}

/* -------------------------------------------------------------------------- */
/* Store                                                                      */
/* -------------------------------------------------------------------------- */

export const useSettingsStore = defineStore('settings', () => {
  const state = reactive<SettingsState>({
    preferences: { ...DEFAULT_PREFERENCES },
    flags: buildEnvFlags(),
    loaded: false,
    version: 1,
  });

  // Overrides locales (sobre-escriben flags de entorno si overrideFlags === true)
  const overrides = ref<Record<string, boolean | undefined>>({});

  // Estrategia: si alguna flag se cambia manualmente, opcionalmente permitir override
  const allowOverrideFlags = ref<boolean>(true);

  /* ---------------------------------- Getters ---------------------------------- */

  const theme = computed(() => state.preferences.theme);
  const language = computed(() => state.preferences.language);
  const density = computed(() => state.preferences.density);
  const collapsed = computed(() => state.preferences.sidebarCollapsed);
  const experimentalUi = computed(() => state.preferences.experimentalUi);

  /**
   * Retorna true si la feature está activa:
   *  - Busca override local primero (si permitido)
   *  - Luego flag compilada
   *  - Fallback false
   */
  function isFeatureEnabled(name: keyof FeatureFlags | string): boolean {
    if (allowOverrideFlags.value && overrides.value[name] != null) {
      return overrides.value[name];
    }
    return state.flags[name] ?? false;
  }

  const featureFlags = computed(() => {
    const out: Record<string, boolean> = {};
    for (const k of Object.keys(state.flags)) {
      const value = isFeatureEnabled(k as keyof FeatureFlags);
      if (value !== undefined) {
        out[k] = value;
      }
    }
    return out as FeatureFlags;
  });

  /* ---------------------------------- Actions ---------------------------------- */

  function applyPreferences(partial: Partial<UserPreferences>) {
    state.preferences = { ...state.preferences, ...partial };
    persist({
      version: state.version,
      preferences: state.preferences,
      overrides: overrides.value,
    });
  }

  function setTheme(t: UserPreferences['theme']) {
    applyPreferences({ theme: t });
  }

  function toggleSidebarCollapse(force?: boolean) {
    const val = typeof force === 'boolean' ? force : !state.preferences.sidebarCollapsed;
    applyPreferences({ sidebarCollapsed: val });
  }

  function setLanguage(lang: string) {
    applyPreferences({ language: lang });
  }

  function setDensity(d: UserPreferences['density']) {
    applyPreferences({ density: d });
  }

  function setExperimentalUi(enabled: boolean) {
    applyPreferences({ experimentalUi: enabled });
  }

  function setDateFormat(format: UserPreferences['dateFormat']) {
    applyPreferences({ dateFormat: format });
  }

  function overrideFlag(name: string, value: boolean) {
    if (!allowOverrideFlags.value) return;
    overrides.value[name] = value;
    persist({
      version: state.version,
      preferences: state.preferences,
      overrides: overrides.value,
    });
  }

  function clearFlagOverride(name: string) {
    if (overrides.value[name] != null) {
      delete overrides.value[name];
      persist({
        version: state.version,
        preferences: state.preferences,
        overrides: overrides.value,
      });
    }
  }

  function resetAllOverrides() {
    overrides.value = {};
    persist({
      version: state.version,
      preferences: state.preferences,
      overrides: overrides.value,
    });
  }

  function reloadEnvFlags() {
    state.flags = buildEnvFlags();
  }

  function load() {
    if (state.loaded) return;
    const saved = loadPersisted();
    if (saved) {
      if (saved.preferences) {
        state.preferences = { ...DEFAULT_PREFERENCES, ...saved.preferences };
      }
      if (saved.overrides) {
        // Filtrar valores undefined para mantener el tipo Record<string, boolean>
        const filteredOverrides: Record<string, boolean> = {};
        for (const [key, value] of Object.entries(saved.overrides)) {
          if (value !== undefined) {
            filteredOverrides[key] = value;
          }
        }
        overrides.value = filteredOverrides;
      }
    }
    state.loaded = true;
  }

  function resetPreferences() {
    state.preferences = { ...DEFAULT_PREFERENCES };
    persist({
      version: state.version,
      preferences: state.preferences,
      overrides: overrides.value,
    });
  }

  /**
   * Simula sincronización asincrónica con un backend (placeholder).
   * Podría ampliarse para enviar preferencia a un endpoint /users/me/settings.
   */
  async function syncWithServer(mock = true) {
    if (!mock) {
      // implementa fetch real aquí
      return;
    }
    if (import.meta.env.DEV) {
      await new Promise((r) => setTimeout(r, 300));
      // eslint-disable-next-line no-console
      console.info('[settings] syncWithServer (mock) OK', {
        prefs: state.preferences,
        overrides: overrides.value,
      });
    }
  }

  /* ---------------------------------- Reacciones ---------------------------------- */

  // Auto-persist minimalista (ya persistimos en applyPreferences / overrides, esto cubre cambios raros)
  watch(
    () => [state.preferences, overrides.value],
    () => {
      persist({
        version: state.version,
        preferences: state.preferences,
        overrides: overrides.value,
      });
    },
    { deep: true },
  );

  // Cargar una vez
  load();

  /* ---------------------------------- Exposed API ---------------------------------- */
  return {
    // State
    state,
    overrides,
    allowOverrideFlags,

    // Getters / Computed
    theme,
    language,
    density,
    collapsed,
    experimentalUi,
    enabledFeatures: (state: SettingsState) => {
      const features: Record<string, boolean> = {};
      for (const key in state.flags) {
        if (state.flags[key] !== undefined) {
          features[key] = state.flags[key]!;
        }
      }
      return features;
    },
    isFeatureEnabled,

    // Actions - preferencias
    setTheme,
    setLanguage,
    setDensity,
    toggleSidebarCollapse,
    setExperimentalUi,
    setDateFormat,
    resetPreferences,

    // Actions - flags
    overrideFlag,
    clearFlagOverride,
    resetAllOverrides,
    reloadEnvFlags,

    // Misc
    applyPreferences,
    load,
    syncWithServer,
    featureFlags,
  };
});

/* ----------------------------------------------------------------------------
 * Ejemplo de uso (referencia)
 * ----------------------------------------------------------------------------
 *
 * import { useSettingsStore } from '@/stores/settings';
 * const settings = useSettingsStore();
 *
 * settings.setTheme('dark');
 * if (settings.isFeatureEnabled('newDashboard')) {
 *   // mostrar nueva UI
 * }
 * settings.overrideFlag('auditLog', true);
 * settings.syncWithServer();
 *
 * ----------------------------------------------------------------------------
 */
