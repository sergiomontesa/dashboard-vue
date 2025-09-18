<template>
  <div class="p-8 pb-24 space-y-10 max-w-5xl">
    <!-- Configuración superior -->
    <section aria-labelledby="top-config-heading" class="space-y-4">
      <h2 id="top-config-heading" class="u-section-title">Configuración superior</h2>
      <div class="config-top-actions">
        <ActionButton
          label="Borrar datos de exploración"
          description="Limpiar caché, cookies y más"
          @click="openDialog('clearData')"
        >
          <TrashIcon class="h-5 w-5" />
        </ActionButton>

        <ActionButton
          label="Administrar cookies"
          description="Control de permisos y almacenamiento"
          @click="openDialog('cookies')"
        >
          <CookieIcon class="h-5 w-5" />
        </ActionButton>

        <ActionButton
          label="Ubicación de descarga"
          description="Cambiar carpeta destino"
          @click="openDialog('downloads')"
        >
          <ArrowDownTrayIcon class="h-5 w-5" />
        </ActionButton>
      </div>
    </section>

    <!-- Perfiles -->
    <section aria-labelledby="profiles-heading" class="space-y-5">
      <h2 id="profiles-heading" class="u-section-title">Perfiles</h2>

      <div class="profile-card">
        <div class="flex items-start gap-5 w-full">
          <div class="avatar-big">
            <span>{{ primaryProfile.initials }}</span>
          </div>
          <div class="flex-1">
            <div class="flex flex-wrap items-start gap-3 justify-between">
              <div class="min-w-[240px]">
                <h3 class="text-base font-semibold leading-tight">
                  {{ primaryProfile.name }}
                </h3>
                <p
                  v-if="primaryProfile.note"
                  class="mt-1 text-[13px] text-neutral-500 dark:text-neutral-400 max-w-prose"
                >
                  {{ primaryProfile.note }}
                  <button class="u-link ml-1" type="button" @click="showPrivacy = !showPrivacy">
                    {{ showPrivacy ? 'Ocultar' : 'Declaración de privacidad' }}
                  </button>
                </p>
                <transition name="fade">
                  <p
                    v-if="showPrivacy"
                    class="mt-2 text-[12px] leading-snug text-neutral-500 dark:text-neutral-400 max-w-[42ch]"
                  >
                    Tus datos de sincronización (favoritos, contraseñas, historial y más) se cifran
                    y se asocian a tu cuenta. Puedes desactivar esta sincronización en cualquier
                    momento.
                  </p>
                </transition>
              </div>
              <div class="flex items-center gap-2 min-w-[360px]">
                <label class="sr-only" for="accountSelect">Elegir una cuenta</label>
                <select
                  id="accountSelect"
                  v-model="selectedAccountId"
                  class="select h-10 flex-1"
                  aria-label="Elegir una cuenta"
                  @change="onSelectAccount"
                >
                  <option v-for="acc in accounts" :key="acc.id" :value="acc.id">
                    {{ acc.email }}
                  </option>
                </select>
                <button class="btn btn-primary btn-base whitespace-nowrap" @click="signIn">
                  {{ primaryProfile.signedIn ? 'Gestionar' : 'Iniciar sesión' }}
                </button>
              </div>
            </div>

            <div class="actions">
              <button class="btn btn-outline btn-xs" @click="createNewProfile">Nuevo perfil</button>
              <button class="btn btn-outline btn-xs" @click="openProfilesManager">
                Administrar perfiles
              </button>
              <button class="btn btn-outline btn-xs" @click="toggleSync">
                {{ syncEnabled ? 'Desactivar sincronización' : 'Activar sincronización' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Configuración del perfil -->
    <section aria-labelledby="profile-config-heading" class="space-y-5">
      <h2 id="profile-config-heading" class="u-section-title">Configuración del perfil</h2>

      <div class="card divide-y divide-neutral-200 dark:divide-neutral-700">
        <ProfileOption
          v-for="opt in profileOptions"
          :key="opt.id"
          :title="opt.title"
          :description="opt.description"
          :badge="opt.badge"
          :action="opt.action"
          :disabled="opt.disabled"
          :icon="opt.icon"
          @click="handleProfileOption(opt)"
        />

        <!-- Sincronizar -->
        <div
          class="option-row cursor-pointer"
          @click="toggleSync"
          role="button"
          :aria-pressed="syncEnabled"
        >
          <div class="flex flex-col">
            <span class="font-medium">Sincronizar</span>
            <span class="text-[12px] text-neutral-500 dark:text-neutral-400 max-w-[55ch]">
              {{
                syncEnabled
                  ? 'La sincronización está activa para favoritos, extensiones y más.'
                  : 'Activa la sincronización para mantener la experiencia en todos tus dispositivos.'
              }}
            </span>
          </div>
          <div
            class="toggle"
            :data-on="syncEnabled"
            role="switch"
            :aria-checked="syncEnabled"
            tabindex="0"
            @click.stop="toggleSync"
            @keydown.space.prevent="toggleSync"
            @keydown.enter.prevent="toggleSync"
          >
            <span class="toggle-thumb"></span>
          </div>
        </div>

        <!-- Microsoft Rewards -->
        <div class="option-row">
          <div class="flex flex-col">
            <span class="font-medium">Microsoft Rewards</span>
            <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Canjea puntos por tarjetas regalo y más
            </span>
          </div>
          <button class="btn btn-soft btn-xs" @click="rewardsJoined = !rewardsJoined">
            {{ rewardsJoined ? 'Ver puntos' : 'Unirse' }}
          </button>
        </div>

        <!-- Importar -->
        <div class="option-row">
          <div class="flex flex-col mr-4">
            <span class="font-medium">Importar datos de navegador</span>
            <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Favoritos, contraseñas, extensiones y más
            </span>
          </div>
          <button class="btn btn-outline btn-xs" @click="openDialog('importWizard')">
            Importar
          </button>
        </div>

        <!-- Preferencias perfil -->
        <div class="option-row cursor-pointer" @click="openDialog('profilePrefs')">
          <div class="flex flex-col">
            <span class="font-medium">Preferencias de perfil</span>
            <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Nombre, imagen y color
            </span>
          </div>
          <ChevronRightIcon class="h-5 w-5 text-neutral-400" />
        </div>

        <!-- Compartir datos -->
        <div class="option-row cursor-pointer" @click="openDialog('windowsShare')">
          <div class="flex flex-col">
            <span class="font-medium">
              Compartir datos de exploración con otras características de Windows
            </span>
            <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Permite a servicios mejorar sugerencias y experiencias personalizadas
            </span>
          </div>
          <ChevronRightIcon class="h-5 w-5 text-neutral-400" />
        </div>
      </div>
    </section>

    <!-- Diálogo -->
    <transition name="fade">
      <div
        v-if="activeDialog"
        class="fixed inset-0 z-40 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        :aria-label="dialogTitle"
      >
        <div class="absolute inset-0 bg-neutral-900/40 backdrop-blur-sm" @click="closeDialog"></div>
        <div
          class="relative w-full max-w-lg card-elevated p-6 flex flex-col gap-4"
          @keydown.esc="closeDialog"
        >
          <header class="flex items-start justify-between">
            <h3 class="text-lg font-semibold leading-tight">
              {{ dialogTitle }}
            </h3>
            <button class="btn-icon" aria-label="Cerrar" @click="closeDialog">
              <XMarkIcon class="h-5 w-5 text-neutral-500 dark:text-neutral-400" />
            </button>
          </header>

          <div
            class="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300 max-h-[50vh] overflow-auto pr-1 u-scroll-thin"
          >
            <component
              :is="dialogComponent"
              :context="activeDialog"
              @close="closeDialog"
              @confirm="confirmDialog"
            />
          </div>
          <footer class="flex justify-end gap-2 pt-2">
            <button class="btn btn-outline btn-base" @click="closeDialog">Cerrar</button>
            <button v-if="dialogCanConfirm" class="btn btn-primary btn-base" @click="confirmDialog">
              Aceptar
            </button>
          </footer>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
/**
 * Versión sin JSX: todos los componentes internos usan plantillas (template string o SFC pattern)
 * para evitar la necesidad de plugin JSX / TSX.
 */
import {
  ChevronRightIcon,
  TrashIcon,
  ArrowDownTrayIcon,
  XMarkIcon,
  CloudArrowUpIcon,
  CircleStackIcon,
  GlobeAltIcon,
  UserCircleIcon,
} from '@heroicons/vue/24/outline';
import { ref, computed, defineComponent } from 'vue';
import type { PropType } from 'vue';
import { config } from '@/config/env';

/* -------------------------------------------------------------
 * Icono Cookie (no existe en heroicons)
 * ----------------------------------------------------------- */
const CookieIcon = defineComponent({
  name: 'CookieIcon',
  template: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"
      class="h-5 w-5">
      <path d="M21 12.75A9.75 9.75 0 0111.25 3 3.75 3.75 0 0015 6.75 3.75 3.75 0 0018.75 10.5 3.75 3.75 0 0121 12.75z" />
      <path d="M12 21a9 9 0 110-18 9.75 9.75 0 010 19.5A9.7 9.7 0 0112 21z" />
      <path d="M9.75 12.75h.008v.008H9.75v-.008zM14.25 10.5h.008v.008h-.008V10.5zM12.75 15h.008v.008h-.008V15z" />
    </svg>
  `,
});

/* -------------------------------------------------------------
 * Estado principal de perfiles
 * ----------------------------------------------------------- */
interface Account {
  id: string;
  email: string;
}

const primaryProfile = ref({
  name: 'Perfil 1',
  initials: 'P1',
  note: 'Realice una copia de seguridad de los datos de exploración y vea sus favoritos, contraseñas y mucho más en todos sus dispositivos.',
  signedIn: false,
});

const accounts = ref<Account[]>([
  { id: 'a1', email: 'sergiomontesa@hotmail.com' },
  { id: 'a2', email: 'otro.usuario@example.com' },
]);

const selectedAccountId = ref(accounts.value[0]?.id ?? '');

function onSelectAccount() {
  /* Hook para lógica extra si hiciera falta */
}

const showPrivacy = ref(false);
const syncEnabled = ref(false);
const rewardsJoined = ref(false);

function toggleSync() {
  syncEnabled.value = !syncEnabled.value;
}

function signIn() {
  primaryProfile.value.signedIn = true;
}

function createNewProfile() {
  const idx = accounts.value.length + 1;
  accounts.value.push({ id: 'a' + idx, email: `nuevo.perfil${idx}@example.com` });
  const last = accounts.value[accounts.value.length - 1];
  selectedAccountId.value = last ? last.id : '';
}

function openProfilesManager() {
  openDialog('profilesManager');
}

/* -------------------------------------------------------------
 * Opciones de perfil
 * ----------------------------------------------------------- */
interface ProfileOptionConfig {
  id: string;
  title: string;
  description?: string;
  badge?: string;
  action?: string;
  disabled?: boolean;
  icon?: any;
}

const profileOptions = ref<ProfileOptionConfig[]>([
  {
    id: 'cloud-backup',
    title: 'Copia en la nube',
    description: 'Respaldar datos cifrados del perfil',
    icon: CloudArrowUpIcon,
    badge: 'Beta',
  },
  {
    id: 'data-usage',
    title: 'Uso de datos',
    description: 'Resumen del consumo de recursos',
    icon: CircleStackIcon,
  },
  {
    id: 'region-services',
    title: 'Servicios por región',
    description: 'Experiencia según país o área',
    icon: GlobeAltIcon,
  },
  {
    id: 'perfil-general',
    title: 'Información general del perfil',
    description: 'Alias, color y avatar',
    icon: UserCircleIcon,
  },
]);

function handleProfileOption(opt: ProfileOptionConfig) {
  openDialog('generic');
  if (config.isDev) {
    console.debug('[ProfilesSettings] Opción perfil:', opt.id);
  }
}

/* -------------------------------------------------------------
 * Dialog system
 * ----------------------------------------------------------- */
type DialogKind =
  | 'clearData'
  | 'cookies'
  | 'downloads'
  | 'importWizard'
  | 'profilePrefs'
  | 'windowsShare'
  | 'profilesManager'
  | 'generic'
  | null;

const activeDialog = ref<DialogKind>(null);

const dialogTitle = computed(() => {
  switch (activeDialog.value) {
    case 'clearData':
      return 'Borrar datos de exploración';
    case 'cookies':
      return 'Administrar cookies';
    case 'downloads':
      return 'Ubicación de descargas';
    case 'importWizard':
      return 'Importar datos de navegador';
    case 'profilePrefs':
      return 'Preferencias de perfil';
    case 'windowsShare':
      return 'Compartir datos con Windows';
    case 'profilesManager':
      return 'Gestor de perfiles';
    case 'generic':
      return 'Acción';
    default:
      return '';
  }
});

const dialogCanConfirm = computed(
  () =>
    activeDialog.value &&
    ['clearData', 'profilePrefs', 'windowsShare'].includes(activeDialog.value),
);

function openDialog(kind: DialogKind) {
  activeDialog.value = kind;
}

function closeDialog() {
  activeDialog.value = null;
}

function confirmDialog() {
  /* Simulación acción */
  closeDialog();
}

/* -------------------------------------------------------------
 * Componentes internos sin JSX
 * ----------------------------------------------------------- */

/* ActionButton */
const ActionButton = defineComponent({
  name: 'ActionButton',
  props: {
    label: { type: String, required: true },
    description: { type: String, default: '' },
  },
  emits: ['click'],
  setup(props, { emit, slots }) {
    return {
      props,
      slots,
      onPress: () => emit('click'),
    };
  },
  template: `
    <button
      type="button"
      class="card group relative flex items-start gap-3 px-4 py-3 w-full max-w-[240px] hover:shadow-md transition-shadow text-left"
      @click="onPress"
    >
      <span
        class="mt-0.5 flex h-10 w-10 items-center justify-center rounded-md bg-blue-50 text-blue-600
               dark:bg-blue-900/40 dark:text-blue-300 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/60 transition-colors"
      >
        <slot />
      </span>
      <span class="flex flex-col leading-tight">
        <span class="font-medium tracking-tight text-[13.5px]">{{ props.label }}</span>
        <span
          v-if="props.description"
          class="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 line-clamp-2"
        >{{ props.description }}</span>
      </span>
    </button>
  `,
});

/* ProfileOption */
const ProfileOption = defineComponent({
  name: 'ProfileOption',
  props: {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    badge: { type: String, default: '' },
    action: { type: String, default: '' },
    disabled: { type: Boolean, default: false },
    icon: { type: Object as PropType<any>, default: null },
  },
  emits: ['click'],
  setup(props, { emit }) {
    return { props, emit };
  },
  template: `
    <div
      class="option-row cursor-pointer"
      :class="props.disabled ? 'opacity-60 cursor-not-allowed' : ''"
      role="button"
      :aria-disabled="props.disabled"
      :tabindex="props.disabled ? -1 : 0"
      @click="!props.disabled && emit('click')"
      @keydown.enter.prevent="!props.disabled && emit('click')"
      @keydown.space.prevent="!props.disabled && emit('click')"
    >
      <div class="flex items-center gap-3">
        <component
          v-if="props.icon"
          :is="props.icon"
          class="h-5 w-5 text-neutral-400"
        />
        <div class="flex flex-col">
          <span class="font-medium">{{ props.title }}</span>
          <span
            v-if="props.description"
            class="text-[12px] text-neutral-500 dark:text-neutral-400"
          >{{ props.description }}</span>
        </div>
        <span
          v-if="props.badge"
          class="badge-blue ml-2 whitespace-nowrap"
        >{{ props.badge }}</span>
      </div>
      <div class="flex items-center gap-2">
        <span
          v-if="props.action"
          class="text-[12px] text-neutral-500 dark:text-neutral-400"
        >{{ props.action }}</span>
        <ChevronRightIcon class="h-5 w-5 text-neutral-400" />
      </div>
    </div>
  `,
});

/* ClearDataDialog */
const ClearDataDialog = defineComponent({
  name: 'ClearDataDialog',
  setup() {
    const selected = ref<string[]>(['cache', 'history']);
    const options = [
      { id: 'cache', label: 'Archivos e imágenes en caché' },
      { id: 'history', label: 'Historial de exploración' },
      { id: 'cookies', label: 'Cookies y otros datos del sitio' },
      { id: 'passwords', label: 'Contraseñas guardadas' },
    ];
    function toggle(id: string) {
      const idx = selected.value.indexOf(id);
      if (idx >= 0) selected.value.splice(idx, 1);
      else selected.value.push(id);
    }
    return { selected, options, toggle };
  },
  template: `
    <div class="space-y-4">
      <p>Selecciona los elementos a eliminar. Esta acción no se puede deshacer.</p>
      <ul class="space-y-2">
        <li v-for="o in options" :key="o.id">
          <label class="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              class="accent-blue-600"
              :checked="selected.includes(o.id)"
              @change="toggle(o.id)"
            />
            <span>{{ o.label }}</span>
          </label>
        </li>
      </ul>
    </div>
  `,
});

/* CookiesDialog */
const CookiesDialog = defineComponent({
  name: 'CookiesDialog',
  setup() {
    const thirdPartyBlocked = ref(true);
    function toggle() {
      thirdPartyBlocked.value = !thirdPartyBlocked.value;
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    }
    return { thirdPartyBlocked, toggle, onKey };
  },
  template: `
    <div class="space-y-4">
      <p>Configura cómo el navegador maneja las cookies y datos de sitios.</p>
      <label class="flex items-center justify-between gap-4 py-2">
        <span class="text-sm">Bloquear cookies de terceros</span>
        <div
          class="toggle"
          :data-on="thirdPartyBlocked"
          role="switch"
          :aria-checked="thirdPartyBlocked"
          tabindex="0"
          @click="toggle"
          @keydown="onKey"
        >
          <span class="toggle-thumb"></span>
        </div>
      </label>
      <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
        Bloquear estas cookies puede afectar el comportamiento de algunos sitios.
      </p>
    </div>
  `,
});

/* DownloadsDialog */
const DownloadsDialog = defineComponent({
  name: 'DownloadsDialog',
  setup() {
    const folder = ref('C:/Users/Usuario/Downloads');
    function update(e: Event) {
      folder.value = (e.target as HTMLInputElement).value;
    }
    return { folder, update };
  },
  template: `
    <div class="space-y-4">
      <p>Selecciona la carpeta predeterminada para las descargas.</p>
      <input
        class="input"
        :value="folder"
        @input="update"
      />
      <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
        Cada vez que descargues, los archivos se guardarán automáticamente aquí a menos que se solicite otra ubicación.
      </p>
    </div>
  `,
});

/* ImportDialog */
const ImportDialog = defineComponent({
  name: 'ImportDialog',
  setup() {
    const sources = ['Chrome', 'Firefox', 'Archivo HTML', 'Archivo CSV'];
    const selectedSource = ref('Chrome');
    const items = ['Favoritos', 'Contraseñas', 'Historial', 'Extensiones'];
    const selectedItems = ref<string[]>([...items]);

    function toggleItem(i: string) {
      const idx = selectedItems.value.indexOf(i);
      if (idx >= 0) selectedItems.value.splice(idx, 1);
      else selectedItems.value.push(i);
    }

    function onSource(e: Event) {
      selectedSource.value = (e.target as HTMLSelectElement).value;
    }

    return { sources, selectedSource, items, selectedItems, toggleItem, onSource };
  },
  template: `
    <div class="space-y-6">
      <div>
        <label class="text-sm font-medium mb-2 block">Fuente</label>
        <select
          class="select"
          :value="selectedSource"
          @change="onSource"
        >
          <option
            v-for="s in sources"
            :key="s"
            :value="s"
          >{{ s }}</option>
        </select>
      </div>
      <div>
        <p class="text-sm font-medium mb-3">Elementos a importar</p>
        <ul class="space-y-2">
          <li v-for="i in items" :key="i">
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                class="accent-blue-600"
                :checked="selectedItems.includes(i)"
                @change="toggleItem(i)"
              />
              <span>{{ i }}</span>
            </label>
          </li>
        </ul>
      </div>
    </div>
  `,
});

/* ProfilePrefsDialog */
const ProfilePrefsDialog = defineComponent({
  name: 'ProfilePrefsDialog',
  setup() {
    const name = ref('Perfil 1');
    const color = ref('#2563eb');
    function onName(e: Event) {
      name.value = (e.target as HTMLInputElement).value;
    }
    function onColor(e: Event) {
      color.value = (e.target as HTMLInputElement).value;
    }
    return { name, color, onName, onColor };
  },
  template: `
    <div class="space-y-5">
      <div>
        <label class="text-sm font-medium mb-1 block">Nombre de perfil</label>
        <input
          class="input"
          :value="name"
          @input="onName"
        />
      </div>
      <div>
        <label class="text-sm font-medium mb-1 block">Color de tema</label>
        <input
          type="color"
          class="h-10 w-20 cursor-pointer rounded-md border border-neutral-300 dark:border-neutral-600 bg-transparent"
          :value="color"
          @input="onColor"
        />
      </div>
      <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
        Los cambios se aplicarán al cerrar este diálogo.
      </p>
    </div>
  `,
});

/* WindowsShareDialog */
const WindowsShareDialog = defineComponent({
  name: 'WindowsShareDialog',
  setup() {
    const enabled = ref(false);
    function toggle() {
      enabled.value = !enabled.value;
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    }
    return { enabled, toggle, onKey };
  },
  template: `
    <div class="space-y-4">
      <p>Permite que otras funcionalidades de Windows utilicen tus datos de exploración para mejorar recomendaciones y experiencias.</p>
      <div
        class="toggle"
        :data-on="enabled"
        role="switch"
        :aria-checked="enabled"
        tabindex="0"
        @click="toggle"
        @keydown="onKey"
      >
        <span class="toggle-thumb"></span>
      </div>
      <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
        Esta configuración se puede revertir en cualquier momento.
      </p>
    </div>
  `,
});

/* ProfilesManagerDialog */
const ProfilesManagerDialog = defineComponent({
  name: 'ProfilesManagerDialog',
  setup() {
    const profiles = ref([
      { id: 'p1', name: 'Trabajo', color: '#2563eb' },
      { id: 'p2', name: 'Personal', color: '#16a34a' },
    ]);
    return { profiles };
  },
  template: `
    <div class="space-y-5">
      <p>Administra todos los perfiles disponibles en este dispositivo.</p>
      <ul class="space-y-2">
        <li
          v-for="p in profiles"
          :key="p.id"
          class="flex items-center gap-3 p-2 rounded-md border border-neutral-200 dark:border-neutral-700"
        >
          <span
            class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white"
            :style="{ background: p.color }"
          >
            {{ p.name.charAt(0).toUpperCase() }}
          </span>
          <span class="font-medium">{{ p.name }}</span>
          <button class="btn btn-outline btn-xs ml-auto" type="button">Editar</button>
        </li>
      </ul>
      <button class="btn btn-soft btn-base" type="button">
        Añadir perfil
      </button>
    </div>
  `,
});

/* GenericDialog */
const GenericDialog = defineComponent({
  name: 'GenericDialog',
  props: {
    context: { type: String, default: '' },
  },
  template: `
    <div>
      <p class="text-sm">
        Acción: <strong>{{ context }}</strong>. Este es un contenedor genérico para demostración.
      </p>
    </div>
  `,
});

/* Mapeo dinámico para <component :is="..."> */
const dialogComponent = computed(() => {
  const map: Record<string, any> = {
    clearData: ClearDataDialog,
    cookies: CookiesDialog,
    downloads: DownloadsDialog,
    importWizard: ImportDialog,
    profilePrefs: ProfilePrefsDialog,
    windowsShare: WindowsShareDialog,
    profilesManager: ProfilesManagerDialog,
    generic: GenericDialog,
  };
  return map[activeDialog.value || 'generic'] || GenericDialog;
});
</script>

<style scoped>
/* Ajustes locales adicionales si se requieren */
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
