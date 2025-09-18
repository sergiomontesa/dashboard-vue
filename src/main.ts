import { createApp, reactive, watch } from 'vue'

import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import './assets/main.css'
// Permisos / roles / directivas
import { registerRoleCatalog } from '@/permissions/roleCatalog'
import { installPermissionsDirectives } from '@/permissions/directives'
import { usePermissionsStore } from '@/stores/permissions'
// (Opcional) Si se desea asegurar la inicialización temprana de auth store
import { useAuthStore } from '@/stores/auth'

/**

 * Pequeño gestor de tema (light / dark / system) sin dependencias externas.

 * Guarda preferencia del usuario en localStorage (clave: theme).

 *
 * NOTA: Asegúrate de haber instalado las dependencias antes de ejecutar:
 *   npm install
 * (o pnpm install / yarn) para que las tipificaciones de Vue estén disponibles.
 *
 * Si en algún contexto persiste un error con import.meta.env, se puede
 * forzar un casteo seguro (ver uso más abajo) para evitar falsos positivos
 * sin deshabilitar el chequeo estricto global.
 */

const app = createApp(App)

const pinia = createPinia()

app.use(pinia)

app.use(router)

// Inicializar auth store temprano (tokens + interceptores ya configurados en su init interno)
const auth = useAuthStore()

// Registrar catálogo de roles base antes de montar (idempotente)
const perms = usePermissionsStore()
registerRoleCatalog(perms)

// Instalar directivas de permisos (v-scan / v-role y alias v-auth-scan / v-auth-role)
installPermissionsDirectives(app, { prefix: 'auth' })

app.mount('#app')
