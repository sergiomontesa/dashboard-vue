<script setup lang="ts">
/**
 * ProfilePopover
 * ----------------------------------------------------------------------------------
 * Desplegable de información y acciones de perfil con soporte para modo inline
 * o flotante (teleport). Incluye:
 *  - Avatar / iniciales
 *  - Email + nombre
 *  - Selección de cuenta activa (accounts)
 *  - Acciones rápidas (nuevo perfil, gestionar, preferencias, cerrar sesión)
 *
 * Se eliminó cualquier rastro de soporte dark mode.
 */

import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import {
  ChevronDownIcon,
  Cog6ToothIcon,
  ArrowRightEndOnRectangleIcon,
  UserPlusIcon,
  UserGroupIcon,
} from '@heroicons/vue/24/outline';

interface ProfileAccount {
  id: string;
  email: string;
  label?: string;
  avatarUrl?: string;
  initials?: string;
  active?: boolean;
}

interface Props {
  name?: string;
  email?: string;
  avatarUrl?: string;
  initials?: string;
  accounts?: ProfileAccount[];
  mode?: 'detached' | 'inline';
  defaultOpen?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  name: 'Perfil 1',
  email: 'usuario@example.com',
  initials: 'U',
  accounts: () => [],
  mode: 'detached',
  defaultOpen: false,
});

const emit = defineEmits<{
  (e: 'sign-in'): void;
  (e: 'sign-out'): void;
  (e: 'open-change', v: boolean): void;
  (e: 'new-profile'): void;
  (e: 'manage-profiles'): void;
  (e: 'settings'): void;
  (e: 'select-account', account: ProfileAccount): void;
}>();

const open = ref(props.defaultOpen);
const showAccounts = ref(false);
const triggerRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const dropdownRef = ref<HTMLElement | null>(null);
const alignRight = ref(true);
const panelStyles = ref<Record<string, string>>({});

function toggle() {
  setOpen(!open.value);
}

function setOpen(v: boolean) {
  if (open.value === v) return;
  open.value = v;
  emit('open-change', v);

  if (v && props.mode === 'detached') {
    nextTick(() => {
      computePanelPosition();
      trapFocus();
    });
  } else {
    releaseFocus();
  }
  if (!v) showAccounts.value = false;
}

function toggleAccounts() {
  showAccounts.value = !showAccounts.value;
}

function selectAccount(a: ProfileAccount) {
  emit('select-account', a);
  showAccounts.value = false;
}

watch(
  () => props.mode,
  () => {
    if (open.value && props.mode === 'detached') nextTick(computePanelPosition);
  },
);

function computePanelPosition() {
  if (!triggerRef.value || props.mode !== 'detached') return;
  const rect = triggerRef.value.getBoundingClientRect();
  const width = panelRef.value?.offsetWidth || 360;
  const vw = window.innerWidth;
  const spaceRight = vw - rect.right;
  alignRight.value = spaceRight >= width - 24;
  const tentativeLeft = alignRight.value ? rect.right - width : rect.left;
  const clampedLeft = Math.max(8, Math.min(tentativeLeft, vw - width - 8));
  panelStyles.value = {
    position: 'fixed',
    top: `${rect.bottom + 8}px`,
    left: `${clampedLeft}px`,
    zIndex: '1000',
  };
}

/**
 * Cerrar por click exterior
 */
let outsideHandler: ((e: Event) => void) | null = null;
function onOutside(e: Event) {
  if (!open.value) return;
  const target = e.target as Node;
  if (
    panelRef.value &&
    !panelRef.value.contains(target) &&
    triggerRef.value &&
    !triggerRef.value.contains(target)
  ) {
    setOpen(false);
  }
}

/**
 * Focus trap (solo detached)
 */
let previousActive: HTMLElement | null = null;

function trapFocus() {
  if (props.mode !== 'detached' || !panelRef.value) return;
  previousActive = document.activeElement as HTMLElement | null;
  const focusables = getFocusable(panelRef.value);
  (focusables[0] || panelRef.value)?.focus();
  panelRef.value.addEventListener('keydown', onTrapKey);
}

function releaseFocus() {
  if (panelRef.value) panelRef.value.removeEventListener('keydown', onTrapKey);
  if (previousActive) {
    previousActive.focus();
    previousActive = null;
  }
}

function getFocusable(root: HTMLElement): HTMLElement[] {
  const selectors = [
    'button:not(:disabled)',
    'a[href]',
    'input:not(:disabled)',
    'select:not(:disabled)',
    'textarea:not(:disabled)',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',');
  return Array.from(root.querySelectorAll<HTMLElement>(selectors)).filter(
    (el) => !el.hasAttribute('disabled') && !el.getAttribute('aria-hidden'),
  );
}

function onTrapKey(e: KeyboardEvent) {
  if (e.key !== 'Tab' || !panelRef.value) return;
  const focusables = getFocusable(panelRef.value);
  if (!focusables.length) return;
  const activeElement = document.activeElement as HTMLElement | null;
  if (!activeElement) return;
  const idx = focusables.indexOf(activeElement);
  if (idx === -1) return; // Element not in focusables array
  if (e.shiftKey && idx === 0) {
    e.preventDefault();
    focusables[focusables.length - 1]?.focus();
  } else if (!e.shiftKey && idx === focusables.length - 1) {
    e.preventDefault();
    focusables[0]?.focus();
  }
}

function onEsc(e: KeyboardEvent) {
  if (e.key === 'Escape' && open.value) {
    setOpen(false);
    triggerRef.value?.focus();
  }
}

onMounted(() => {
  outsideHandler = onOutside;
  document.addEventListener('mousedown', outsideHandler);
  document.addEventListener('touchstart', outsideHandler);
  window.addEventListener('keydown', onEsc);
  window.addEventListener('resize', computePanelPosition);
  window.addEventListener('scroll', computePanelPosition, true);
  if (open.value && props.mode === 'detached') nextTick(computePanelPosition);
});

onBeforeUnmount(() => {
  if (outsideHandler) {
    document.removeEventListener('mousedown', outsideHandler);
    document.removeEventListener('touchstart', outsideHandler);
  }
  window.removeEventListener('keydown', onEsc);
  window.removeEventListener('resize', computePanelPosition);
  window.removeEventListener('scroll', computePanelPosition, true);
  releaseFocus();
});
</script>

<template>
  <div class="relative inline-flex" :class="{ 'w-full': props.mode === 'inline' }">
    <!-- Trigger -->
    <button
      ref="triggerRef"
      type="button"
      class="btn btn-outline btn-base items-center gap-2 pl-2 pr-3"
      aria-haspopup="dialog"
      :aria-expanded="open"
      @click="toggle"
    >
      <span
        v-if="props.avatarUrl"
        class="w-7 h-7 rounded-full overflow-hidden bg-neutral-200 flex items-center justify-center"
      >
        <img :src="props.avatarUrl" alt="" class="w-full h-full object-cover" />
      </span>
      <span v-else class="avatar w-7 h-7 text-xs font-semibold">
        {{ props.initials || 'U' }}
      </span>

      <span class="flex flex-col items-start leading-tight text-left">
        <span class="text-[13px] font-medium -mb-0.5 truncate max-w-[140px]">{{ props.name }}</span>
        <span class="text-[11px] text-neutral-500 truncate max-w-[140px]">
          {{ props.email }}
        </span>
      </span>

      <ChevronDownIcon
        class="h-4 w-4 ms-1 transition-transform"
        :class="open ? 'rotate-180' : ''"
      />
    </button>

    <!-- Inline panel -->
    <transition name="scale-fade">
      <div
        v-if="open && props.mode === 'inline'"
        ref="panelRef"
        class="popover-panel mt-2 w-[360px] max-w-[92vw] outline-none"
        role="dialog"
        aria-label="Menú de perfil"
      >
        <div class="p-5 pb-4 flex gap-4">
          <div class="flex-shrink-0">
            <div
              v-if="props.avatarUrl"
              class="w-14 h-14 rounded-full overflow-hidden bg-neutral-200 flex items-center justify-center"
            >
              <img :src="props.avatarUrl" alt="" class="w-full h-full object-cover" />
            </div>
            <div v-else class="avatar w-14 h-14 text-base font-semibold">
              {{ props.initials?.substring(0, 2) || 'U' }}
            </div>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <h2 class="font-semibold leading-snug text-neutral-800 truncate">
                  {{ props.name }}
                </h2>
                <p class="text-xs text-neutral-500 truncate">{{ props.email }}</p>
              </div>
              <button
                class="btn-icon"
                aria-label="Configuración de perfil"
                @click="emit('settings')"
              >
                <Cog6ToothIcon class="h-5 w-5 text-neutral-500" />
              </button>
            </div>
            <p class="mt-2 text-[11px] leading-snug text-neutral-500">
              Realice una copia de seguridad de los datos de exploración y vea sus favoritos,
              contraseñas y mucho más en todos sus dispositivos.
            </p>
            <a href="#" class="u-link text-[11px] inline-block mt-1">Declaración de privacidad</a>
          </div>
        </div>

        <!-- Accounts selector -->
        <div class="px-5">
          <label
            class="block text-[11px] font-medium uppercase tracking-wide text-neutral-500 mb-1"
          >
            Elegir una cuenta
          </label>
          <div class="relative">
            <button
              ref="dropdownRef"
              type="button"
              class="select cursor-pointer text-left pr-9 h-10 flex items-center"
              aria-haspopup="listbox"
              aria-label="Seleccionar cuenta"
              :aria-expanded="showAccounts"
              @click="toggleAccounts"
            >
              <div class="flex items-center gap-2 overflow-hidden">
                <span v-if="props.accounts.length" class="avatar w-6 h-6 text-[10px]">
                  {{
                    (
                      props.accounts.find((a) => a.active)?.initials ||
                      props.accounts.find((a) => a.active)?.email?.charAt(0) ||
                      'U'
                    ).toUpperCase()
                  }}
                </span>
                <span class="truncate text-sm">
                  {{ props.accounts.find((a) => a.active)?.email || props.email }}
                </span>
              </div>
              <ChevronDownIcon
                class="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400"
                :class="showAccounts ? 'rotate-180' : ''"
              />
            </button>

            <transition name="fade">
              <ul
                v-if="showAccounts"
                class="absolute z-20 mt-1 w-full max-h-60 overflow-auto rounded-md border border-neutral-200 bg-white shadow-md focus:outline-none"
                role="listbox"
              >
                <li
                  v-for="a in props.accounts"
                  :key="a.id"
                  @click="selectAccount(a)"
                  class="px-3 py-2 cursor-pointer text-sm flex items-center gap-2 hover:bg-neutral-100"
                  :class="a.active ? 'bg-blue-50 text-blue-700 font-medium' : 'text-neutral-700'"
                >
                  <span class="avatar w-6 h-6 text-[10px]">
                    {{ a.initials || a.email.charAt(0).toUpperCase() }}
                  </span>
                  <span class="truncate">{{ a.email }}</span>
                  <span
                    v-if="a.active"
                    class="ml-auto text-[10px] rounded px-1 py-0.5 bg-blue-600 text-white"
                  >
                    Activa
                  </span>
                </li>
                <li class="border-t border-neutral-200">
                  <button
                    class="w-full text-left px-3 py-2 text-sm hover:bg-neutral-100 flex items-center gap-2"
                    @click.stop="emit('new-profile')"
                  >
                    <UserPlusIcon class="h-4 w-4 text-neutral-500" />
                    Configurar un nuevo perfil personal
                  </button>
                </li>
                <li>
                  <button
                    class="w-full text-left px-3 py-2 text-sm hover:bg-neutral-100 flex items-center gap-2"
                    @click.stop="emit('manage-profiles')"
                  >
                    <UserGroupIcon class="h-4 w-4 text-neutral-500" />
                    Otros perfiles
                  </button>
                </li>
              </ul>
            </transition>
          </div>

          <button class="btn btn-primary btn-base w-full mt-3" @click="emit('sign-in')">
            Iniciar sesión para sincronizar los datos
          </button>
        </div>

        <!-- Actions -->
        <div class="mt-5 border-t border-neutral-200">
          <div class="p-2 flex flex-col gap-1">
            <button
              class="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100 transition-colors"
              @click="emit('new-profile')"
            >
              <UserPlusIcon class="h-5 w-5 text-neutral-500" />
              Configurar un nuevo perfil personal
            </button>
            <button
              class="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100 transition-colors"
              @click="emit('manage-profiles')"
            >
              <UserGroupIcon class="h-5 w-5 text-neutral-500" />
              Otros perfiles
            </button>
            <button
              class="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100 transition-colors"
              @click="emit('settings')"
            >
              <Cog6ToothIcon class="h-5 w-5 text-neutral-500" />
              Preferencias de perfil
            </button>
            <button
              class="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
              @click="emit('sign-out')"
            >
              <ArrowRightEndOnRectangleIcon class="h-5 w-5" />
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Detached panel -->
    <teleport to="body">
      <transition name="scale-fade">
        <div
          v-if="open && props.mode === 'detached'"
          ref="panelRef"
          class="popover-panel w-[360px] max-w-[92vw] outline-none"
          role="dialog"
          aria-label="Menú de perfil"
          :style="panelStyles"
        >
          <!-- Header -->
          <div class="p-5 pb-4 flex gap-4">
            <div class="flex-shrink-0">
              <div
                v-if="props.avatarUrl"
                class="w-14 h-14 rounded-full overflow-hidden bg-neutral-200 flex items-center justify-center"
              >
                <img :src="props.avatarUrl" alt="" class="w-full h-full object-cover" />
              </div>
              <div v-else class="avatar w-14 h-14 text-base font-semibold">
                {{ props.initials?.substring(0, 2) || 'U' }}
              </div>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <h2 class="font-semibold leading-snug text-neutral-800 truncate">
                    {{ props.name }}
                  </h2>
                  <p class="text-xs text-neutral-500 truncate">{{ props.email }}</p>
                </div>
                <button
                  class="btn-icon"
                  aria-label="Configuración de perfil"
                  @click="emit('settings')"
                >
                  <Cog6ToothIcon class="h-5 w-5 text-neutral-500" />
                </button>
              </div>
              <p class="mt-2 text-[11px] leading-snug text-neutral-500">
                Realice una copia de seguridad de los datos de exploración y vea sus favoritos,
                contraseñas y mucho más en todos sus dispositivos.
              </p>
              <a href="#" class="u-link text-[11px] inline-block mt-1">Declaración de privacidad</a>
            </div>
          </div>

          <!-- Accounts -->
          <div class="px-5">
            <label
              class="block text-[11px] font-medium uppercase tracking-wide text-neutral-500 mb-1"
            >
              Elegir una cuenta
            </label>
            <div class="relative">
              <button
                ref="dropdownRef"
                type="button"
                class="select cursor-pointer text-left pr-9 h-10 flex items-center"
                aria-haspopup="listbox"
                aria-label="Seleccionar cuenta"
                :aria-expanded="showAccounts"
                @click="toggleAccounts"
              >
                <div class="flex items-center gap-2 overflow-hidden">
                  <span v-if="props.accounts.length" class="avatar w-6 h-6 text-[10px]">
                    {{
                      (
                        props.accounts.find((a) => a.active)?.initials ||
                        props.accounts.find((a) => a.active)?.email?.charAt(0) ||
                        'U'
                      ).toUpperCase()
                    }}
                  </span>
                  <span class="truncate text-sm">
                    {{ props.accounts.find((a) => a.active)?.email || props.email }}
                  </span>
                </div>
                <ChevronDownIcon
                  class="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400"
                  :class="showAccounts ? 'rotate-180' : ''"
                />
              </button>
              <transition name="fade">
                <ul
                  v-if="showAccounts"
                  class="absolute z-20 mt-1 w-full max-h-60 overflow-auto rounded-md border border-neutral-200 bg-white shadow-md focus:outline-none"
                  role="listbox"
                >
                  <li
                    v-for="a in props.accounts"
                    :key="a.id"
                    @click="selectAccount(a)"
                    class="px-3 py-2 cursor-pointer text-sm flex items-center gap-2 hover:bg-neutral-100"
                    :class="a.active ? 'bg-blue-50 text-blue-700 font-medium' : 'text-neutral-700'"
                  >
                    <span class="avatar w-6 h-6 text-[10px]">
                      {{ a.initials || a.email.charAt(0).toUpperCase() }}
                    </span>
                    <span class="truncate">{{ a.email }}</span>
                    <span
                      v-if="a.active"
                      class="ml-auto text-[10px] rounded px-1 py-0.5 bg-blue-600 text-white"
                    >
                      Activa
                    </span>
                  </li>
                  <li class="border-t border-neutral-200">
                    <button
                      class="w-full text-left px-3 py-2 text-sm hover:bg-neutral-100 flex items-center gap-2"
                      @click.stop="emit('new-profile')"
                    >
                      <UserPlusIcon class="h-4 w-4 text-neutral-500" />
                      Configurar un nuevo perfil personal
                    </button>
                  </li>
                  <li>
                    <button
                      class="w-full text-left px-3 py-2 text-sm hover:bg-neutral-100 flex items-center gap-2"
                      @click.stop="emit('manage-profiles')"
                    >
                      <UserGroupIcon class="h-4 w-4 text-neutral-500" />
                      Otros perfiles
                    </button>
                  </li>
                </ul>
              </transition>
            </div>
            <button class="btn btn-primary btn-base w-full mt-3" @click="emit('sign-in')">
              Iniciar sesión para sincronizar los datos
            </button>
          </div>

          <!-- Actions -->
          <div class="mt-5 border-t border-neutral-200">
            <div class="p-2 flex flex-col gap-1">
              <button
                class="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100 transition-colors"
                @click="emit('new-profile')"
              >
                <UserPlusIcon class="h-5 w-5 text-neutral-500" />
                Configurar un nuevo perfil personal
              </button>
              <button
                class="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100 transition-colors"
                @click="emit('manage-profiles')"
              >
                <UserGroupIcon class="h-5 w-5 text-neutral-500" />
                Otros perfiles
              </button>
              <button
                class="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100 transition-colors"
                @click="emit('settings')"
              >
                <Cog6ToothIcon class="h-5 w-5 text-neutral-500" />
                Preferencias de perfil
              </button>
              <button
                class="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-red-600 hover:bg-red-100 transition-colors"
                @click="emit('sign-out')"
              >
                <ArrowRightEndOnRectangleIcon class="h-5 w-5" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      </transition>
    </teleport>
  </div>
</template>

<style scoped>
/* Animaciones */
.scale-fade-enter-active {
  transition:
    opacity 140ms ease,
    transform 140ms ease;
}
.scale-fade-enter-from {
  opacity: 0;
  transform: scale(0.96);
}
.scale-fade-leave-active {
  transition:
    opacity 120ms ease,
    transform 120ms ease;
}
.scale-fade-leave-to {
  opacity: 0;
  transform: scale(0.98);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 120ms ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.popover-panel {
  background: #ffffff;
  border: 1px solid #e5e5e5; /* Approx. neutral-200 */
  box-shadow:
    0 2px 6px -1px rgba(0 0 0 / 0.15),
    0 4px 12px -2px rgba(0 0 0 / 0.08);
}
</style>
