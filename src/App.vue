<template>
  <div class="layout-root">
    <Sidebar
      v-model="currentSection"
      :collapsed="sidebarCollapsed"
      :force-expand-group="forceExpandGroup"
      @request-uncollapse="onRequestUncollapse"
      @select="navigateToSection"
    />

    <div class="flex-1 flex flex-col">
      <AppHeader
        :collapsed="sidebarCollapsed"
        @toggle-sidebar="sidebarCollapsed = !sidebarCollapsed"
        :accounts="accounts"
        @sign-in="onSignIn"
        @sign-out="onSignOut"
        @new-profile="addMockProfile"
        @manage-profiles="openProfilesDialog"
        @select-account="activateAccount"
      />

      <main class="flex-1 overflow-y-auto u-scroll-thin flex flex-col">
        <!-- Título de sección dentro del área de contenido -->
        <div class="px-8 pt-6 pb-2">
          <h2 class="text-xl font-semibold tracking-tight text-neutral-800">
            {{ sectionTitle }}
          </h2>
        </div>
        <div class="flex-1">
          <router-view />
        </div>
      </main>
      <AppFooter :email="APP_CONTACT_EMAIL" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { provide, ref, computed, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Sidebar from './components/Sidebar.vue'
import { SETTINGS_SECTIONS } from './router'
import AppHeader from './components/layout/AppHeader.vue'
import AppFooter from './components/layout/AppFooter.vue'
import { AppMeta, APP_CONTACT_EMAIL } from './constants/app'

provide('AppMeta', AppMeta)

const sidebarCollapsed = ref(false)
const forceExpandGroup = ref<string | null>(null)

function onRequestUncollapse(groupId: string) {
  sidebarCollapsed.value = false
  forceExpandGroup.value = groupId
  nextTick(() => {
    if (forceExpandGroup.value === groupId) {
      forceExpandGroup.value = null
    }
  })
}

// Router
const route = useRoute()
const router = useRouter()

const currentSection = ref<string>((route.meta.sectionId as string) || 'profiles')

watch(
  () => route.meta.sectionId,
  (val) => {
    if (typeof val === 'string') currentSection.value = val
  }
)

function navigateToSection(id: string) {
  const target = SETTINGS_SECTIONS.find((s) => s.id === id)
  if (target) {
    router.push(target.path)
  }
}

const sectionTitle = computed(() => {
  const section = SETTINGS_SECTIONS.find((s) => s.id === currentSection.value)
  return section?.label || 'Configuración'
})

/* Cuentas para el popover */
interface Account {
  id: string
  email: string
  initials?: string
  active?: boolean
}

const accounts = ref<Account[]>([
  { id: 'acc1', email: 'sergiomontesa@hotmail.com', initials: 'SM', active: true },
  { id: 'acc2', email: 'otro.usuario@example.com', initials: 'OU', active: false },
])

function activateAccount(a: Account) {
  accounts.value.forEach((acc) => (acc.active = acc.id === a.id))
}

function addMockProfile() {
  const n = accounts.value.length + 1
  accounts.value.push({
    id: 'acc' + n,
    email: `nuevo.perfil${n}@example.com`,
    initials: 'NP',
    active: false,
  })
}

function openProfilesDialog() {
  console.info('Abrir gestor de perfiles (ejemplo)')
}

function onSignIn() {
  console.info('Sign-in accionada')
}

function onSignOut() {
  console.info('Sign-out accionada')
}
</script>

<style scoped>
/* Estilos específicos mínimos para App (el resto está en main.css) */
</style>
