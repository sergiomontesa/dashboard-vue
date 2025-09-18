<template>
  <footer
    class="app-footer h-12 flex items-center justify-between px-6 text-xs bg-neutral-900 text-neutral-400 select-none"
    role="contentinfo"
  >
    <div class="flex items-center gap-3 min-w-0">
      <span class="truncate">
        {{ copyright }}
      </span>

      <span v-if="showVersion" class="text-neutral-500 select-all">v{{ version }}</span>
    </div>

    <div class="flex items-center gap-4">
      <a
        v-if="contactEmail"
        class="hover:text-neutral-200 underline-offset-2 focus-visible:outline-none focus:ring-2 focus:ring-blue-500/40 rounded px-1"
        :href="`mailto:${contactEmail}`"
      >
        {{ contactEmail }}
      </a>

      <!-- Slot para enlaces extra -->
      <slot />
    </div>
  </footer>
</template>

<script setup lang="ts">
import { inject, computed } from 'vue'
import { APP_CONTACT_EMAIL, APP_COPYRIGHT, APP_VERSION, AppMeta, type AppMetaShape } from '@/constants/app'

interface Props {
  showVersion?: boolean
  email?: string
}

const props = withDefaults(defineProps<Props>(), {
  showVersion: true,
  email: undefined,
})

// Permitimos inyección de metadatos (si el root los proporciona)
const injectedMeta = inject<AppMetaShape>('AppMeta', AppMeta)

const version = computed(() => injectedMeta.version || APP_VERSION)

const contactEmail = computed(() => props.email || injectedMeta.contact || APP_CONTACT_EMAIL)

const copyright = injectedMeta?.copyright || APP_COPYRIGHT || `© ${new Date().getFullYear()} ${injectedMeta?.name || ''}`.trim()
</script>

<style scoped>
/* Estilos específicos mínimos, el grueso está en main.css (clase .app-footer) */
</style>
