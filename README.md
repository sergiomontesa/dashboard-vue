# Dashboard Vue (Configuración / Settings Panel)

Panel de configuración modular construido con **Vue 3 + TypeScript + Vite + TailwindCSS v4** orientado a:
- Mostrar estructura escalable de secciones (perfiles, contraseñas, extensiones, descargas, etc.)
- Ejemplificar organización limpia (stores, router, permisos, feature flags)
- Servir como base para añadir lógica real (persistencia, APIs, auth, auditoría)

---

## 1. Características Clave

- Vue 3 Composition API + Tipado estricto
- Routing dinámico y lazy import por sección
- Sistema de permisos / roles escalable (stores + guards)
- Feature flags via variables de entorno (`VITE_FEATURE_*`)
- Estilos utilitarios con Tailwind v4 y tokens @theme
- Componentes reutilizables (toggle, popovers, layouts)
- Eliminado soporte dark mode para reducir complejidad (solo modo claro)
- Fallbacks robustos sin runtime template compilation
- Separación de vistas (views) vs componentes reutilizables (components)

---

## 2. Estructura de Carpetas (Resumen)

```
src/
 ├─ assets/           # CSS global, tokens, estilos base
 ├─ components/       # Componentes UI y funcionales (ProfilePopover, Sidebar, etc.)
 ├─ components/ui/    # Controles atómicos (ToggleSwitch, etc.)
 ├─ config/           # Normalización de entorno (env.ts)
 ├─ constants/        # Constantes de marca/app
 ├─ router/           # Definición de rutas, guards y fallbacks
 ├─ stores/           # Pinia stores (auth, permissions, settings, user)
 ├─ views/            # Vistas/Secciones (settings/*)
 ├─ permissions/      # Catálogo y utilidades de permisos/roles
 ├─ main.ts           # Bootstrap de la aplicación
 └─ env.d.ts          # Tipado de variables de entorno y defines compile-time
```

---

## 3. Requisitos Previos

- Node.js 18+ (recomendado LTS)
- pnpm / npm / yarn
- Endpoints configurados según `.env.*` (si se usan)

---

## 4. Instalación y Ejecución

```bash
# Instalar dependencias
npm install

# Desarrollo
npm run dev

# Build producción
npm run build

# Previsualizar build
npm run preview
```

---

## 5. Gestión de Entornos

Archivos incluidos:
- `.env`
- `.env.development`
- `.env.staging`
- `.env.production`
- `.env.local.example`

Guía completa: `docs/environments.md`

Variables clave:
- `VITE_API_BASE`, `VITE_AUTH_API`, `VITE_ANALYTICS_API`
- `VITE_FEATURE_*` (feature flags)
- `APP_ENV` / `__APP_ENV__`

Helper:
```ts
import { ENV } from '@/config/env'
console.log(ENV.apiBase, ENV.flags)
```

---

## 6. Scripts Útiles

| Script              | Descripción                     |
|---------------------|---------------------------------|
| `dev`               | Servidor de desarrollo          |
| `build`             | Compilación producción          |
| `preview`           | Servir build local              |
| (sugerido) `lint`   | Linter (añadir configuración)   |
| (sugerido) `typecheck` | Verificación TS estricta     |

---

## 7. Permisos y Roles

- Catálogo central y validación
- Guards aplican scopes / roles (ALL vs ANY)
- Integración con stores: `auth`, `permissions`, `user`
- Fácil extensión hacia backend real

---

## 8. Feature Flags

Declaración: `VITE_FEATURE_<NOMBRE>` (parseo en store settings)

Ejemplos:
- `VITE_FEATURE_AUDIT_LOG`
- `VITE_FEATURE_NEW_DASHBOARD`

Uso:
```ts
import { useSettingsStore } from '@/stores/settings'
const s = useSettingsStore()
if (s.flags.newDashboard) {
  // activar funcionalidad
}
```

---

## 9. Estilos y Diseño

- Tailwind v4 + tokens `@theme`
- Eliminado dark mode (clases `dark:` removidas)
- Componentes refactorizados (ej. ProfilePopover)
- Personalización en `assets/main.css`

---

## 10. Eliminación de Dark Mode

Motivación:
- Menos complejidad y superficie de errores

Acciones:
- Eliminadas clases `dark:*`
- Eliminadas rutas / toggles relacionados

Reintroducción (futuro):
- Añadir toggle + clase global `dark`
- Rehabilitar variantes condicionales

---

## 11. Fallbacks y Errores

- Fallbacks ahora usan `render()` (no `template:` runtime)
- Evita el warning: runtime compilation not supported
- Para vistas placeholder complejas: crear SFC dedicado

---

## 12. Próximas Mejoras Sugeridas

1. Tests (Vitest) para `env.ts` y feature flags
2. Auditoría accesibilidad (axe-core)
3. Script de lint + formateo
4. Logging central condicionado por `VITE_LOG_LEVEL`
5. i18n progresivo
6. Documentar flujo de permisos avanzado

---

## 13. Convenciones Rápidas

| Área        | Convención                                      |
|-------------|--------------------------------------------------|
| Componentes | PascalCase (`ProfilePopover.vue`)                |
| Views       | Sufijo `View` (`PasswordsView.vue`)              |
| Stores      | Un dominio por archivo                          |
| Imports     | Alias `@/`                                      |
| Env         | Prefijo `VITE_` para exponer al cliente          |
| CSS         | Utilidades claras + tokens                      |

---

## 14. Solución de Problemas Comunes

| Problema                           | Causa                                   | Solución                        |
|-----------------------------------|-----------------------------------------|---------------------------------|
| Runtime template warning          | Uso de `template:` en objeto inline     | Usar `render()` o SFC           |
| Variable env indefinida           | Falta prefijo `VITE_`                   | Renombrar / revisar modo build  |
| Utilidad Tailwind “unknown”       | Contexto no procesado / scope           | Mover a global / CSS plano      |
| Flag siempre `false`              | Valor distinto a string `true`          | Usar exactamente `true`         |
| Layout tras cleanup dark roto     | Faltó alternativa clara                  | Añadir clase light equivalente  |

---

## 15. Licencia

(Definir: MIT / Apache-2.0 / Propietaria / TBD)

---

## 16. Contacto

Valor por defecto configurable: `support@example.com`

---

## 17. Contribución

- PRs y propuestas bienvenidas
- Añadir nuevas flags documentándolas
- Mantener consistencia de tipado y estilos

---

## 18. FAQ Rápido

**¿Por qué no funciona una variable?**  
No tiene prefijo `VITE_` o no está en el modo correcto.

**¿Puedo usar plantillas inline?**  
No con la build runtime-only. Usa SFC o render().

**¿Cómo activo una nueva sección?**  
Añade lazy import en router y marca `implemented: true` (si usas bandera similar).

---

## 19. Meta

Este proyecto pretende ser una base educativa/extendible más que un producto final listo para producción. Ajusta estrictamente seguridad, validaciones y hardening antes de exponerlo públicamente.

---

¿Necesitas una sección adicional (CI/CD, despliegue Docker, integración backend real, línea de tiempo de mejoras)? Pídelo y se agrega. ¡Listo!
