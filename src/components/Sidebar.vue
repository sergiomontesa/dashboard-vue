<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'

import {
  UserCircleIcon,
  KeyIcon,
  ShieldCheckIcon,
  PaintBrushIcon,
  HomeIcon,
  LanguageIcon,
  ArrowDownTrayIcon,
  PuzzlePieceIcon,
  CpuChipIcon,
  ArrowPathIcon,
  RocketLaunchIcon,
  InformationCircleIcon,
  MagnifyingGlassIcon,
  ChevronRightIcon,
} from '@heroicons/vue/24/outline'
import { useRouter } from 'vue-router'

interface NavItem {
  id: string
  label: string
  icon?: any
  children?: NavItem[]
}

const props = defineProps<{
  modelValue?: string

  collapsed?: boolean

  /**
   * Forzar que un grupo (por su id root, p.ej. 'languages') aparezca expandido
   * cuando el padre lo indique (por ejemplo tras un uncollapse externo).
   */
  forceExpandGroup?: string | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void

  (e: 'select', value: string): void

  /**
   * Solicita al contenedor que descolapse el sidebar y enfoque el grupo dado.
   */
  (e: 'request-uncollapse', groupId: string): void
}>()

const router = useRouter()

// ---------------------------------------------------------------------------
// Sincronizar sub‑selección de idiomas (activeLanguageChild) con la ruta actual
// ---------------------------------------------------------------------------
function syncLanguageFromRoute(r = router.currentRoute.value) {
  const child = (r.meta as any)?.languageChild as string | undefined
  if ((r.meta as any)?.sectionId === 'languages' && child) {
    internalActive.value = 'languages'
    activeLanguageChild.value = `languages-${child}`
    // Aseguramos que el grupo de idiomas aparezca expandido cuando navegamos directo
    if (!expanded.value.has('languages')) {
      expanded.value.add('languages')
      expanded.value = new Set(expanded.value) // forzar reactividad
    }
  }
}

// Ejecutar al montar (ruta inicial)
syncLanguageFromRoute()

// Escuchar cambios de ruta
watch(
  () => router.currentRoute.value,
  (r) => syncLanguageFromRoute(r)
)

const search = ref('')
const internalActive = ref(props.modelValue ?? 'profiles')

/**
 * Si un sub‑item de idiomas está activo, guardamos su id aquí.
 * La sección principal activa sigue siendo 'languages' para no romper rutas externas.
 */
const activeLanguageChild = ref<string | null>(null)

/**
 * Estado de expansión de secciones con hijos.
 */
const expanded = ref<Set<string>>(new Set())

function isExpanded(id: string) {
  return expanded.value.has(id)
}
function toggleExpand(id: string) {
  if (expanded.value.has(id)) {
    expanded.value.delete(id)
  } else {
    expanded.value.add(id)
  }
  // Forzar referencia nueva para reactividad
  expanded.value = new Set(expanded.value)
}

const items: NavItem[] = [
  { id: 'profiles', label: 'Perfiles', icon: UserCircleIcon },
  { id: 'passwords', label: 'Contraseñas y autocompletar', icon: KeyIcon },
  { id: 'privacy', label: 'Privacidad, búsqueda y servicios', icon: ShieldCheckIcon },
  { id: 'appearance', label: 'Apariencia', icon: PaintBrushIcon },
  { id: 'home', label: 'Página de inicio, inicio y pestaña nueva', icon: HomeIcon },
  {
    id: 'languages',
    label: 'Idiomas',
    icon: LanguageIcon,
    children: [
      { id: 'languages-preferred', label: 'Idiomas preferidos' },
      { id: 'languages-spellcheck', label: 'Corrección ortográfica' },
      { id: 'languages-translation', label: 'Traducción automática' },
      { id: 'languages-region', label: 'Formato regional' },
    ],
  },
  { id: 'downloads', label: 'Descargas', icon: ArrowDownTrayIcon },
  { id: 'extensions', label: 'Extensiones', icon: PuzzlePieceIcon },
  { id: 'system', label: 'Sistema y rendimiento', icon: CpuChipIcon },
  { id: 'reset', label: 'Restablecer configuración', icon: ArrowPathIcon },
  { id: 'ai', label: 'Innovaciones de la inteligencia artificial', icon: RocketLaunchIcon },
  { id: 'about', label: 'Acerca de', icon: InformationCircleIcon },
]

interface FlatEntry {
  id: string
  label: string
  depth: number
  parentId?: string
  hasChildren: boolean
  original: NavItem
  isChild: boolean
  icon?: any
}

const flatVisible = computed<FlatEntry[]>(() => {
  const q = search.value.trim().toLowerCase()
  const filtering = q.length > 0

  const out: FlatEntry[] = []

  for (const root of items) {
    if (!root.children) {
      // Item simple
      if (!filtering || root.label.toLowerCase().includes(q)) {
        out.push({
          id: root.id,
          label: root.label,
          depth: 0,
          hasChildren: false,
          original: root,
          isChild: false,
          icon: root.icon,
        })
      }
      continue
    }

    // Root con hijos (idiomas)
    const parentMatches = root.label.toLowerCase().includes(q)
    const childMatches = (root.children || []).filter((c) => c.label.toLowerCase().includes(q))

    // Decidir si se muestra el root
    if (!filtering || parentMatches || childMatches.length) {
      out.push({
        id: root.id,
        label: root.label,
        depth: 0,
        hasChildren: true,
        original: root,
        isChild: false,
        icon: root.icon,
      })

      const shouldShowChildren =
        (filtering && parentMatches) || (filtering && !parentMatches && childMatches.length > 0) || (!filtering && isExpanded(root.id))

      if (shouldShowChildren) {
        const listChildren = filtering && !parentMatches ? childMatches : root.children || []
        for (const child of listChildren) {
          out.push({
            id: child.id,
            label: child.label,
            depth: 1,
            parentId: root.id,
            hasChildren: false,
            original: child,
            isChild: true,
          })
        }
      }
    }
  }

  return out
})

function activate(id: string) {
  const entry = flatVisible.value.find((e) => e.id === id)

  const pushSafe = (name: string) => {
    try {
      router.push({ name })
    } catch (err) {
      console.warn('[Sidebar] Falló la navegación a la ruta:', name, err)
    }
  }

  if (entry?.parentId === 'languages') {
    internalActive.value = 'languages'
    activeLanguageChild.value = id
    emit('update:modelValue', 'languages')
    emit('select', 'languages')

    const childRouteMap: Record<string, string> = {
      'languages-preferred': 'settings-languages-preferred',
      'languages-spellcheck': 'settings-languages-spellcheck',
      'languages-translation': 'settings-languages-translation',
      'languages-region': 'settings-languages-region',
    }
    const routeName = childRouteMap[id]
    if (routeName) pushSafe(routeName)
  } else {
    internalActive.value = id
    if (id !== 'languages') {
      activeLanguageChild.value = null
    }
    emit('update:modelValue', id)
    emit('select', id)
    if (id === 'languages') {
      pushSafe('settings-languages')
    } else {
      pushSafe(`settings-${id}`)
    }
  }
}

watch(
  () => props.modelValue,
  (v) => {
    if (v && v !== internalActive.value) {
      internalActive.value = v
      if (v !== 'languages') activeLanguageChild.value = null
    }
  }
)

const activeForKeyboard = computed(() => {
  if (internalActive.value === 'languages' && activeLanguageChild.value) {
    return activeLanguageChild.value
  }
  return internalActive.value
})

function onKeydown(e: KeyboardEvent) {
  const visible = flatVisible.value
  const currentId = activeForKeyboard.value
  const idx = visible.findIndex((i) => i.id === currentId)
  if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
    e.preventDefault()
    let nextIndex = idx
    if (e.key === 'ArrowDown') nextIndex = (idx + 1) % visible.length
    else if (e.key === 'ArrowUp') nextIndex = (idx - 1 + visible.length) % visible.length
    else if (e.key === 'Home') nextIndex = 0
    else if (e.key === 'End') nextIndex = visible.length - 1
    const next = visible[nextIndex]
    if (next) activate(next.id)
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    const current = visible[idx]
    if (!current) return
    if (current.hasChildren) {
      if (!isExpanded(current.id) && !search.value.trim()) {
        toggleExpand(current.id)
      } else {
        activate(current.id)
      }
    } else {
      activate(current.id)
    }
  } else if (e.key === 'ArrowRight') {
    const current = visible[idx]
    if (current?.hasChildren && !isExpanded(current.id) && !search.value.trim()) {
      e.preventDefault()
      toggleExpand(current.id)
    }
  } else if (e.key === 'ArrowLeft') {
    const current = visible[idx]
    if (current?.hasChildren && isExpanded(current.id) && !search.value.trim()) {
      e.preventDefault()
      toggleExpand(current.id)
    } else if (current?.parentId) {
      e.preventDefault()
      activate(current.parentId)
    }
  }
}

const listRef = ref<HTMLElement | null>(null)

onMounted(() => {
  listRef.value?.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  listRef.value?.removeEventListener('keydown', onKeydown)
})

function isSelected(entry: FlatEntry): boolean {
  if (entry.id === 'languages') {
    return internalActive.value === 'languages' && !activeLanguageChild.value
  }

  if (entry.parentId === 'languages') {
    return activeLanguageChild.value === entry.id
  }

  return internalActive.value === entry.id
}

/**
 * Click handler unificado de cada entrada.
 * - Si es un grupo con hijos y el sidebar está colapsado => pedimos al padre expandir sidebar y luego éste fijará forceExpandGroup.
 * - Si es un grupo con hijos y el sidebar NO está colapsado => expandir/colapsar inline.
 * - Si es un ítem normal => navegar (activate).
 */
function onEntryClick(entry: FlatEntry) {
  if (entry.hasChildren) {
    if (props.collapsed) {
      emit('request-uncollapse', entry.id)
    } else {
      toggleExpand(entry.id)
    }
    return
  }
  activate(entry.id)
}

/**
 * Si el padre forza la expansión de un grupo (por ej. tras descolapsar el sidebar)
 * nos aseguramos de que aparezca expandido y marcado.
 */
watch(
  () => props.forceExpandGroup,
  (val) => {
    if (!val) return
    if (!expanded.value.has(val)) {
      expanded.value.add(val)
      expanded.value = new Set(expanded.value)
    }
    if (val === 'languages') {
      internalActive.value = 'languages'
    }
  },
  { immediate: true }
)
</script>

<template>
  <aside
    :class="[
      'sidebar select-none transition-all duration-200 ease-in-out',
      props.collapsed ? 'sidebar--collapsed' : '',
    ]"
  >
    <div
      class="p-4 pb-2 transition-opacity duration-150"
      :class="props.collapsed ? 'opacity-0 pointer-events-none h-0 p-0 overflow-hidden' : ''"
    >
      <label class="block" :class="props.collapsed ? 'hidden' : ''">
        <span class="sr-only">Buscar en configuración</span>

        <div
          class="flex items-center gap-2 h-10 px-3 rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 focus-within:ring-2 focus-within:ring-blue-500/30"
        >
          <MagnifyingGlassIcon class="h-5 w-5 text-neutral-400 flex-shrink-0" />

          <input
            v-model="search"
            type="text"
            class="flex-1 bg-transparent focus:outline-none text-sm text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
            placeholder="Buscar en configuración"
            autocomplete="off"
            spellcheck="false"
          />
        </div>
      </label>
    </div>

    <nav
      ref="listRef"
      class="flex-1 overflow-y-auto u-scroll-thin px-2 pb-2"
      role="listbox"
      aria-label="Secciones de configuración"
      :aria-activedescendant="activeForKeyboard"
      tabindex="0"
    >
      <template v-if="flatVisible.length">
        <button
          v-for="entry in flatVisible"
          :key="entry.id"
          :id="entry.id"
          role="option"
          :aria-selected="isSelected(entry)"
          :aria-expanded="entry.hasChildren ? isExpanded(entry.id) : undefined"
          @click="onEntryClick(entry)"
          :title="props.collapsed ? entry.label : undefined"
          class="group relative w-full flex items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 ring-blue-500/50"
          :class="[
            entry.isChild ? (props.collapsed ? 'hidden' : 'pl-10') : '',
            props.collapsed ? 'justify-center px-2' : '',
            isSelected(entry)
              ? 'bg-white dark:bg-neutral-800 shadow-sm text-neutral-900 dark:text-neutral-100'
              : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-700/60',
          ]"
        >
          <span
            v-if="!entry.isChild && !props.collapsed"
            class="absolute left-0 top-0 h-full w-1 rounded-r-md transition-colors"
            :class="
              isSelected(entry)
                ? 'bg-blue-600'
                : 'bg-transparent group-hover:bg-neutral-400 dark:group-hover:bg-neutral-500'
            "
          />

          <component
            v-if="!entry.isChild && entry.icon"
            :is="entry.icon"
            class="h-5 w-5 shrink-0 transition-colors"
            :class="
              isSelected(entry)
                ? 'text-blue-600'
                : 'text-neutral-400 group-hover:text-neutral-600 dark:group-hover:text-neutral-200'
            "
          />

          <span
            v-if="entry.isChild && !props.collapsed"
            class="absolute left-5 h-2 w-2 rounded-full"
            :class="
              isSelected(entry)
                ? 'bg-blue-600'
                : 'bg-neutral-300 dark:bg-neutral-500 group-hover:bg-neutral-400 dark:group-hover:bg-neutral-400'
            "
          />

          <span
            v-if="!props.collapsed"
            class="pr-2 leading-snug flex-1 text-left"
            :class="entry.isChild ? 'font-normal text-[13px]' : ''"
          >
            {{ entry.label }}
          </span>

          <button
            v-if="entry.hasChildren && !search.trim() && !props.collapsed"
            type="button"
            class="ml-1 relative z-10 flex items-center justify-center shrink-0 h-5 w-5 text-neutral-400 hover:text-neutral-600 dark:text-neutral-500 dark:hover:text-neutral-300 transition-colors"
            :aria-label="(isExpanded(entry.id) ? 'Colapsar' : 'Expandir') + ' ' + entry.label"
            @click.stop="toggleExpand(entry.id)"
          >
            <ChevronRightIcon
              class="h-5 w-5 transition-transform"
              :class="isExpanded(entry.id) ? 'rotate-90 text-blue-600' : ''"
            />
          </button>
        </button>
      </template>
      <div
        v-else
        class="px-3 py-6 text-sm text-neutral-500 dark:text-neutral-400"
        :class="props.collapsed ? 'hidden' : ''"
      >
        No hay coincidencias.
      </div>
    </nav>

    <div
      class="p-4 border-t border-neutral-200 dark:border-neutral-700 transition-opacity duration-150"
      :class="props.collapsed ? 'opacity-0 pointer-events-none h-0 p-0 overflow-hidden' : ''"
    >
      <button class="w-full btn btn-outline btn-xs py-2">Enviar comentarios</button>
    </div>
  </aside>
</template>

<style scoped>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}

/* Sidebar colapsada */
.sidebar--collapsed {
  width: 72px !important;
  /* Asegura ancho consistente */
}

/* Evitar scroll horizontal al colapsar */
.sidebar--collapsed .u-scroll-thin {
  scrollbar-width: none;
}

.sidebar--collapsed .u-scroll-thin::-webkit-scrollbar {
  display: none;
}
</style>
