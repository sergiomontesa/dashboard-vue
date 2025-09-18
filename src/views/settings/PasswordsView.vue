<template>
  <div class="p-8 pb-28 max-w-6xl space-y-12">
    <!-- Header -->
    <header class="space-y-2">
      <h1 class="text-2xl font-semibold tracking-tight">Contraseñas y autocompletar</h1>
      <p class="text-neutral-600 dark:text-neutral-300 text-sm leading-relaxed max-w-3xl">
        Gestiona contraseñas guardadas, reglas de autocompletado y opciones de seguridad
        relacionadas con formularios. Esta vista es una base inicial y puede ampliarse con
        sincronización remota, cifrado, y políticas avanzadas de organización.
      </p>
    </header>

    <!-- Layout principal: 2 columnas -->
    <div class="grid xl:grid-cols-[1fr_360px] gap-10 items-start">
      <!-- Columna principal -->
      <section class="space-y-10">
        <!-- Bloque: Búsqueda y acciones -->
        <div class="card-elevated p-6 space-y-6">
          <div class="flex flex-col sm:flex-row gap-4 sm:items-center">
            <div class="flex-1 relative">
              <label class="sr-only" for="search-passwords">Buscar contraseñas</label>
              <input
                id="search-passwords"
                v-model="search"
                type="text"
                class="input pl-9"
                placeholder="Buscar por sitio o usuario…"
                autocomplete="off"
              />
              <svg
                class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400 pointer-events-none"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="m19 19-4-4m0 0a6 6 0 1 0-8.485-8.485A6 6 0 0 0 15 15Z" />
              </svg>
            </div>

            <div class="flex gap-2">
              <button class="btn btn-soft btn-base" @click="openAddModal">Añadir</button>
              <button
                class="btn btn-outline btn-base"
                :disabled="!selectedIds.size"
                @click="bulkRemove"
              >
                Eliminar seleccionados
              </button>
            </div>
          </div>

          <div class="text-xs text-neutral-500 dark:text-neutral-400">
            {{ filteredPasswords.length }} contraseña
            <span v-if="filteredPasswords.length !== 1">s</span>
            mostrada
            <span v-if="filteredPasswords.length !== 1">s</span>
            .
          </div>
        </div>

        <!-- Bloque: Tabla de contraseñas -->
        <div class="card-elevated overflow-hidden">
          <div
            class="border-b border-neutral-200 dark:border-neutral-700 px-6 py-3 flex items-center justify-between"
          >
            <h2
              class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300 uppercase"
            >
              Contraseñas guardadas
            </h2>
            <div class="flex items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400">
              <label class="inline-flex items-center gap-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  class="accent-blue-600 rounded-sm"
                  :checked="allVisibleSelected"
                  @change="toggleSelectAllVisible"
                />
                <span>Seleccionar visibles</span>
              </label>
              <button
                class="btn btn-ghost btn-xs"
                :disabled="!selectedIds.size"
                @click="clearSelection"
              >
                Limpiar selección
              </button>
            </div>
          </div>

          <!-- Lista / tabla -->
          <div
            v-if="filteredPasswords.length"
            class="divide-y divide-neutral-200 dark:divide-neutral-700"
          >
            <div
              v-for="pw in filteredPasswords"
              :key="pw.id"
              class="flex flex-col sm:flex-row sm:items-center gap-4 px-6 py-4 group"
              :class="
                selectedIds.has(pw.id)
                  ? 'bg-blue-50 dark:bg-blue-900/20'
                  : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-colors'
              "
            >
              <div class="flex items-start gap-4 flex-1 min-w-0">
                <div class="pt-1">
                  <input
                    type="checkbox"
                    class="accent-blue-600 rounded-sm mt-1"
                    :checked="selectedIds.has(pw.id)"
                    @change="toggleSelected(pw.id)"
                    :aria-label="`Seleccionar ${pw.domain}`"
                  />
                </div>
                <div class="flex-1 min-w-0 space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="font-medium text-sm leading-tight truncate max-w-[240px]">
                      {{ pw.domain }}
                    </h3>
                    <span
                      class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium tracking-wide border border-neutral-300 dark:border-neutral-600 text-neutral-600 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-700/40"
                    >
                      {{ pw.username || 'sin usuario' }}
                    </span>
                    <span
                      v-if="pw.generated"
                      class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide bg-emerald-600 text-white"
                    >
                      Auto
                    </span>
                  </div>
                  <p
                    class="text-[12px] text-neutral-500 dark:text-neutral-400 leading-snug flex items-center gap-2"
                  >
                    <span class="truncate max-w-[260px]" :title="pw.notes || 'Sin notas'">
                      {{ pw.notes || 'Sin notas' }}
                    </span>
                    <span class="text-neutral-300 dark:text-neutral-600">•</span>
                    <span>
                      Actualizado
                      <time :datetime="pw.updatedAt.toISOString()">
                        {{ formatRelative(pw.updatedAt) }}
                      </time>
                    </span>
                  </p>
                </div>
              </div>

              <div class="flex items-center gap-2">
                <button
                  class="btn btn-ghost btn-xs"
                  @click="toggleReveal(pw.id)"
                  :aria-label="revealed.has(pw.id) ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                >
                  <span v-if="revealed.has(pw.id)">Ocultar</span>
                  <span v-else>Ver</span>
                </button>
                <button
                  class="btn btn-outline btn-xs"
                  @click="editPassword(pw.id)"
                  aria-label="Editar entrada"
                >
                  Editar
                </button>
                <button
                  class="btn btn-danger btn-xs"
                  @click="removeOne(pw.id)"
                  aria-label="Eliminar entrada"
                >
                  Borrar
                </button>
              </div>
              <div
                v-if="revealed.has(pw.id)"
                class="bg-neutral-100 dark:bg-neutral-800 rounded-md px-4 py-3 text-[13px] font-mono select-all break-all"
              >
                {{ pw.password }}
              </div>
            </div>
          </div>
          <!-- Vacío -->
          <div v-else class="px-8 py-16 text-center text-sm text-neutral-500 dark:text-neutral-400">
            No hay contraseñas que coincidan con la búsqueda actual.
          </div>
        </div>

        <!-- Bloque: Configuraciones de autocompletar -->
        <div class="card-elevated p-6 space-y-6">
          <div class="space-y-1">
            <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
              Autocompletar y guardado
            </h2>
            <p class="text-[12px] text-neutral-500 dark:text-neutral-400">
              Ajusta preferencias para ofertas de guardado y completado de formularios.
            </p>
          </div>

          <div class="divide-y divide-neutral-200 dark:divide-neutral-700">
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Ofrecer guardar contraseñas</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Muestra un diálogo al detectar un inicio de sesión nuevo.
                </span>
              </div>
              <ToggleSwitch v-model="offerSave" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Autocompletar credenciales</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Rellena automáticamente formularios de login conocidos.
                </span>
              </div>
              <ToggleSwitch v-model="autoFill" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Avisar sobre contraseñas débiles</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Notifica cuando detecte contraseñas reutilizadas o simples.
                </span>
              </div>
              <ToggleSwitch v-model="weakAlerts" />
            </div>
            <div class="option-row">
              <div class="flex flex-col">
                <span class="font-medium">Generador de contraseñas</span>
                <span class="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Sugiere contraseñas fuertes al crear cuentas nuevas.
                </span>
              </div>
              <ToggleSwitch v-model="generatorEnabled" />
            </div>
          </div>
        </div>
      </section>

      <!-- Columna derecha: Panel lateral -->
      <aside class="space-y-10">
        <!-- Estadísticas / Resumen -->
        <div class="card-elevated p-6 space-y-5">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Resumen rápido
          </h2>
          <ul class="space-y-3 text-sm">
            <li class="flex justify-between">
              <span class="text-neutral-500 dark:text-neutral-400">Total guardadas</span>
              <span class="font-medium">{{ passwords.length }}</span>
            </li>
            <li class="flex justify-between">
              <span class="text-neutral-500 dark:text-neutral-400">Generadas</span>
              <span class="font-medium">{{ generatedCount }}</span>
            </li>
            <li class="flex justify-between">
              <span class="text-neutral-500 dark:text-neutral-400">Seleccionadas</span>
              <span class="font-medium">{{ selectedIds.size }}</span>
            </li>
          </ul>
          <div class="pt-1">
            <button
              class="btn btn-outline btn-xs w-full"
              :disabled="!selectedIds.size"
              @click="exportSelected"
            >
              Exportar seleccionadas
            </button>
          </div>
        </div>

        <!-- Bloque: Seguridad -->
        <div class="card-elevated p-6 space-y-5">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Seguridad
          </h2>
          <p class="text-[12px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Próximamente: comprobación contra filtraciones, caducidad y auditoría avanzada de
            contraseñas.
          </p>
          <button class="btn btn-soft btn-base w-full" disabled>
            Ejecutar auditoría (próximamente)
          </button>
        </div>

        <!-- Bloque: Ayuda -->
        <div class="card-elevated p-6 space-y-4">
          <h2 class="text-sm font-semibold tracking-wide text-neutral-600 dark:text-neutral-300">
            Ayuda
          </h2>
          <ul class="text-[13px] space-y-2 text-neutral-600 dark:text-neutral-400">
            <li>• Cómo sincronizar contraseñas entre dispositivos</li>
            <li>• Activar autenticación en dos pasos</li>
            <li>• Recomendaciones de fortaleza</li>
          </ul>
          <button class="btn btn-ghost btn-xs w-full">Ver documentación</button>
        </div>
      </aside>
    </div>

    <!-- Modal Añadir / Editar (placeholder simple) -->
    <transition name="fade">
      <div
        v-if="showAddModal"
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm" @click="closeAddModal" />
        <div
          class="relative w-full max-w-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-md p-6 space-y-6"
        >
          <div class="flex items-start justify-between gap-4">
            <div>
              <h3 class="text-lg font-semibold tracking-tight">Nueva credencial</h3>
              <p class="text-[13px] text-neutral-500 dark:text-neutral-400">
                Introduce el dominio, usuario y contraseña.
              </p>
            </div>
            <button
              class="btn btn-icon hover:bg-neutral-200/60 dark:hover:bg-neutral-700/60"
              @click="closeAddModal"
              aria-label="Cerrar"
            >
              <svg
                class="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form @submit.prevent="createPassword" class="space-y-5">
            <div class="grid sm:grid-cols-2 gap-5">
              <div class="space-y-1">
                <label class="text-sm font-medium" for="new-domain">Dominio</label>
                <input
                  id="new-domain"
                  v-model="newEntry.domain"
                  type="text"
                  required
                  class="input"
                  placeholder="example.com"
                />
              </div>
              <div class="space-y-1">
                <label class="text-sm font-medium" for="new-username">Usuario</label>
                <input
                  id="new-username"
                  v-model="newEntry.username"
                  type="text"
                  class="input"
                  placeholder="usuario"
                />
              </div>
            </div>
            <div class="space-y-1">
              <label class="text-sm font-medium" for="new-password">Contraseña</label>
              <input
                id="new-password"
                v-model="newEntry.password"
                type="text"
                required
                class="input font-mono"
                placeholder="••••••••"
              />
            </div>
            <div class="space-y-1">
              <label class="text-sm font-medium" for="new-notes">Notas</label>
              <textarea
                id="new-notes"
                v-model="newEntry.notes"
                rows="3"
                class="input resize-none"
                placeholder="Notas opcionales"
              />
            </div>
            <div class="flex items-center justify-between pt-2">
              <label class="inline-flex items-center gap-2 text-sm cursor-pointer select-none">
                <input
                  type="checkbox"
                  class="accent-blue-600 rounded"
                  v-model="newEntry.generated"
                />
                <span class="text-neutral-600 dark:text-neutral-300">Marcada como generada</span>
              </label>
              <div class="flex gap-3">
                <button type="button" class="btn btn-ghost btn-base" @click="closeAddModal">
                  Cancelar
                </button>
                <button type="submit" class="btn btn-primary btn-base">Guardar</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'

interface PasswordEntry {
  id: string
  domain: string
  username: string
  password: string
  notes?: string
  generated: boolean
  updatedAt: Date
}

const search = ref('')
const passwords = ref<PasswordEntry[]>([
  {
    id: '1',
    domain: 'example.com',
    username: 'usuario1',
    password: 'S3guro!2024',
    notes: 'Cuenta principal.',
    generated: true,
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 12),
  },
  {
    id: '2',
    domain: 'intranet.local',
    username: 'admin',
    password: 'Admin123',
    notes: 'Acceso temporal.',
    generated: false,
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 42),
  },
  {
    id: '3',
    domain: 'correo.example.com',
    username: 'usuario1',
    password: 'Email-Pass-456',
    notes: '',
    generated: false,
    updatedAt: new Date(Date.now() - 1000 * 60 * 15),
  },
])

/* Selección de filas */
const selectedIds = ref<Set<string>>(new Set())
function toggleSelected(id: string) {
  if (selectedIds.value.has(id)) selectedIds.value.delete(id)
  else selectedIds.value.add(id)
  selectedIds.value = new Set(selectedIds.value)
}
const allVisibleSelected = computed(
  () => filteredPasswords.value.length > 0 && filteredPasswords.value.every((pw) => selectedIds.value.has(pw.id))
)
function toggleSelectAllVisible(e: Event) {
  const checked = (e.target as HTMLInputElement).checked
  if (checked) {
    filteredPasswords.value.forEach((pw) => selectedIds.value.add(pw.id))
  } else {
    filteredPasswords.value.forEach((pw) => selectedIds.value.delete(pw.id))
  }
  selectedIds.value = new Set(selectedIds.value)
}
function clearSelection() {
  selectedIds.value.clear()
  selectedIds.value = new Set(selectedIds.value)
}

/* Mostrar / ocultar contraseña */
const revealed = ref<Set<string>>(new Set())
function toggleReveal(id: string) {
  if (revealed.value.has(id)) revealed.value.delete(id)
  else revealed.value.add(id)
  revealed.value = new Set(revealed.value)
}

/* Filtros */
const filteredPasswords = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return passwords.value
  return passwords.value.filter(
    (p) => p.domain.toLowerCase().includes(q) || p.username.toLowerCase().includes(q) || (p.notes && p.notes.toLowerCase().includes(q))
  )
})

const generatedCount = computed(() => passwords.value.filter((p) => p.generated).length)

/* Toggles de configuración */
const offerSave = ref(true)
const autoFill = ref(true)
const weakAlerts = ref(true)
const generatorEnabled = ref(true)

/* Modal añadir */
const showAddModal = ref(false)
function openAddModal() {
  newEntry.value = {
    domain: '',
    username: '',
    password: '',
    notes: '',
    generated: false,
  }
  showAddModal.value = true
}
function closeAddModal() {
  showAddModal.value = false
}

/* Creación / edición básica */
const newEntry = ref<{
  domain: string
  username: string
  password: string
  notes: string
  generated: boolean
}>({
  domain: '',
  username: '',
  password: '',
  notes: '',
  generated: false,
})

function createPassword() {
  const now = new Date()
  passwords.value.unshift({
    id: crypto.randomUUID(),
    domain: newEntry.value.domain.trim(),
    username: newEntry.value.username.trim(),
    password: newEntry.value.password,
    notes: newEntry.value.notes.trim(),
    generated: newEntry.value.generated,
    updatedAt: now,
  })
  closeAddModal()
}

function editPassword(id: string) {
  // Placeholder para futura edición in-place o modal avanzado
  console.info('[PasswordsView] Editar contraseña:', id)
}

function removeOne(id: string) {
  passwords.value = passwords.value.filter((p) => p.id !== id)
  selectedIds.value.delete(id)
  selectedIds.value = new Set(selectedIds.value)
  revealed.value.delete(id)
  revealed.value = new Set(revealed.value)
}

function bulkRemove() {
  if (!selectedIds.value.size) return
  passwords.value = passwords.value.filter((p) => !selectedIds.value.has(p.id))
  selectedIds.value.clear()
  selectedIds.value = new Set(selectedIds.value)
  revealed.value.clear()
  revealed.value = new Set(revealed.value)
}

function exportSelected() {
  // Placeholder de exportación. En futuro: CSV / JSON cifrado.
  const exporting = passwords.value.filter((p) => selectedIds.value.has(p.id))
  console.info('[PasswordsView] Exportar', exporting.length, 'entradas')
}

/* Util: formato relativo muy básico */
function formatRelative(date: Date): string {
  const diff = Date.now() - date.getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'ahora'
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d`
  return date.toLocaleDateString()
}
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 150ms ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Asegurar que option-row no dependa de px-1 (ya ajustado globalmente) */
.option-row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 0.25rem;
  font-size: 0.875rem;
  align-items: center;
}
</style>
