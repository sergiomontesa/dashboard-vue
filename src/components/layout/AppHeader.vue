<template>
  <header
    class="app-header flex items-center h-14 px-4 gap-4 bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 text-white shadow select-none"
    role="banner"
  >
    <!-- Botón hamburguesa + Branding -->
    <button
      class="btn btn-icon hover:bg-white/15 text-white/90 focus-visible:outline-none focus:ring-2 focus:ring-white/40"
      type="button"
      :aria-label="collapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'"
      :title="collapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'"
      @click="$emit('toggle-sidebar')"
    >
      <!-- Icono hamburguesa -->
      <svg
        v-if="!collapsed"
        xmlns="http://www.w3.org/2000/svg"
        class="h-5 w-5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <line x1="4" y1="7" x2="20" y2="7" />
        <line x1="4" y1="12" x2="20" y2="12" />
        <line x1="4" y1="17" x2="20" y2="17" />
      </svg>
      <!-- Icono (menú colapsado) -->
      <svg
        v-else
        xmlns="http://www.w3.org/2000/svg"
        class="h-5 w-5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M6 6h12M6 12h12M10 18h4" />
      </svg>
    </button>
    <div class="flex items-center gap-2">
      <div
        class="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white/15 ring-1 ring-white/10"
        aria-hidden="true"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-5 h-5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path
            d="M4 12c0-4.418 3.582-8 8-8 1.73 0 3.33.55 4.64 1.49L12 12l4.64 6.51A7.963 7.963 0 0 1 12 20c-4.418 0-8-3.582-8-8z"
          />
        </svg>
      </div>
      <div class="flex flex-col leading-tight">
        <span class="font-semibold tracking-tight text-sm">
          {{ appName }}
        </span>
        <span class="text-[10px] uppercase tracking-wider font-medium text-white/70">
          v{{ appVersion }}
        </span>
      </div>
    </div>

    <!-- Espacio flexible para insertar contenido (ej: breadcrumbs) -->
    <div class="flex-1 min-w-0">
      <slot name="start" />
    </div>

    <!-- Slot adicional antes de los controles -->
    <slot name="pre-actions" />

    <!-- Perfil -->
    <ProfilePopover
      class="ml-1"
      :name="activeAccount?.email.split('@')[0] || 'Perfil'"
      :email="activeAccount?.email"
      :initials="activeAccount?.initials || fallbackInitials"
      :accounts="accounts"
      @sign-in="$emit('sign-in')"
      @sign-out="$emit('sign-out')"
      @new-profile="$emit('new-profile')"
      @manage-profiles="$emit('manage-profiles')"
      @select-account="onSelectAccount"
    />

    <slot name="end" />
  </header>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import ProfilePopover from '@/components/ProfilePopover.vue'
import { APP_NAME, APP_VERSION, AppMeta, type AppMetaShape } from '@/constants/app'

/* Eliminado soporte de tipos para tema (dark/light/system) */

interface Account {
  id: string
  email: string
  initials?: string
  active?: boolean
}

const props = withDefaults(
  defineProps<{
    accounts: Account[]
    collapsed?: boolean
  }>(),
  {
    collapsed: false,
  }
)

const emit = defineEmits<{
  (e: 'sign-in'): void
  (e: 'sign-out'): void
  (e: 'new-profile'): void
  (e: 'manage-profiles'): void
  (e: 'select-account', account: Account): void
  (e: 'toggle-sidebar'): void
}>()

// (Eliminado soporte de inyección de tema)

// Metadatos (se podrían provide/inject, fallback a import estático)
const meta = inject<AppMetaShape>('AppMeta', AppMeta)

const appName = meta.name || APP_NAME
const appVersion = meta.version || APP_VERSION
const fallbackInitials = computed(() =>
  appName
    .split(/[\s_-]+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
)

const activeAccount = computed(() => props.accounts.find((a) => a.active))

function onSelectAccount(acc: Account) {
  emit('select-account', acc)
}

// Eliminado: lógica de label y rotación de tema (dark/system/light)
</script>

<style scoped>
/* Estilos específicos mínimos, utilidades ya en main.css */
</style>
