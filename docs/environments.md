# Entornos y Variables de Configuración

Este documento describe cómo se gestionan los entornos, las variables de configuración y las flags de características en el proyecto. Incluye convenciones, orden de precedencia, seguridad y pautas para extender la configuración.

---

## 1. Objetivos

- Centralizar configuración de endpoints, metadatos y feature flags.
- Tener entornos diferenciados (development, staging, production).
- Facilitar overrides locales sin riesgo de versionar secretos.
- Asegurar consistencia (ej. URLs con “/” final).
- Evitar lecturas dispersas de `import.meta.env.*`; en su lugar, usar el helper central (`src/config/env.ts`).

---

## 2. Archivos .env Proporcionados

| Archivo                    | Propósito                                                                 | Versionado | Expone al bundle (prefijo VITE_*) |
|---------------------------|---------------------------------------------------------------------------|------------|----------------------------------|
| `.env`                    | Base genérica con valores por defecto                                    | Sí         | Sí (solo claves VITE_)           |
| `.env.development`        | Overrides para desarrollo local                                           | Sí         | Sí                                |
| `.env.staging`            | Pre-producción / validaciones finales                                     | Sí         | Sí                                |
| `.env.production`         | Producción                                                                | Sí         | Sí                                |
| `.env.local.example`      | Plantilla para crear `.env.local`                                         | Sí         | Sí                                |
| `.env.local` (manual)     | Overrides personales (NO versionar)                                       | No         | Sí                                |
| `.env.[mode].local`       | Overrides específicos por modo (opcional)                                 | No         | Sí                                |

> Importante: Cualquier variable que **no** empiece por `VITE_` no estará disponible en el código del cliente.  
> Variables sin `VITE_` pueden ser leídas/inyectadas en tiempo de compilación (ej. `APP_ENV` -> `__APP_ENV__`).

---

## 3. Precedencia de Variables (Vite)

De menor a mayor prioridad:

1. `.env`
2. `.env.local`
3. `.env.[mode]`
4. `.env.[mode].local`

El “mode” es el pasado a comandos como:  
- `npm run dev` → mode `development` (por defecto)  
- `npm run build --mode staging` → mode `staging`  
- `npm run build --mode production` → mode `production`

---

## 4. Constantes Compile-Time vs Runtime

Se inyectan en `vite.config.ts` (sección `define`) y quedan “tree-shakeadas”:

| Constante        | Fuente típica                         | Uso                                |
|------------------|----------------------------------------|------------------------------------|
| `__APP_ENV__`     | `APP_ENV` o fallback `mode`            | Lógica condicional por entorno     |
| `__API_BASE__`    | `VITE_API_BASE`                       | Base API primaria                   |
| `__AUTH_API__`    | `VITE_AUTH_API`                       | Endpoint auth separado              |
| `__ANALYTICS_API__` | `VITE_ANALYTICS_API`                | Telemetría / analíticas             |

Estas se combinan con variables `import.meta.env.VITE_*` dentro de `src/config/env.ts`. Evita consumir directamente `import.meta.env`; siempre que sea posible, importa la configuración ya normalizada:

```ts
import { ENV } from '@/config/env'

console.log(ENV.apiBase) // URL ya saneada
```

---

## 5. Helper Central: `src/config/env.ts`

Responsabilidades:
- Unificar origen de valores (constantes inyectadas y `import.meta.env.*`).
- Normalizar trailing slash.
- Exponer flags booleanas parseadas.
- Emitir advertencias en DEV si faltan recursos críticos (ej. `VITE_API_BASE` vacío).

Campos expuestos (ejemplo típico):

| Propiedad         | Descripción                                      |
|-------------------|--------------------------------------------------|
| `appEnv`          | Entorno lógico (`development`, `staging`, ...)   |
| `baseUrl`         | Base pública de enrutamiento                     |
| `apiBase`         | API principal normalizada                        |
| `authApi`         | API auth (puede ser null si no aplica)           |
| `analyticsApi`    | Endpoint analíticas                             |
| `isDev` / `isProd`| Flags de conveniencia                            |
| `flags`           | Feature flags parseadas                          |

---

## 6. Feature Flags

Convención: `VITE_FEATURE_<NOMBRE>`  
Se leen y parsean en el store de settings (`buildEnvFlags()`).

Ejemplo actual:
- `VITE_FEATURE_AUDIT_LOG`
- `VITE_FEATURE_NEW_DASHBOARD`

Para añadir una nueva:

1. Declarar en `.env.*`:
   ```
   VITE_FEATURE_FAST_SYNC=true
   ```
2. (Opcional) Tipar/centralizar si necesitas TS estricto.
3. Añadir su lectura en `buildEnvFlags()`:
   ```ts
   fastSync: parseBoolFlag(env.VITE_FEATURE_FAST_SYNC, false)
   ```
4. Consumir vía store o `ENV.flags.fastSync`.

---

## 7. Buenas Prácticas de Seguridad

| Práctica | Descripción |
|----------|-------------|
| No secretos en `VITE_` | Todo lo con `VITE_` termina en el bundle legible por el cliente. |
| Backend controla claves privadas | Tokens firmados, API keys sensibles y secretos: solo servidor. |
| Usa variables de despliegue privadas | Orquesta (CI/CD) puede inyectar build-time secrets NO expuestos. |
| Revisa `git diff` antes de commitear | Evita filtrar endpoints internos no públicos. |

---

## 8. Ejemplos de Uso

### Mostrar versión y nombre
```ts
import { APP_NAME, APP_VERSION } from '@/constants/app'
console.log(`${APP_NAME} v${APP_VERSION}`)
```

### Condición por entorno
```ts
import { ENV } from '@/config/env'

if (ENV.isDev) {
  console.debug('[demo] Modo desarrollo activo')
}
```

### Consumir feature flag
```ts
import { useSettingsStore } from '@/stores/settings'
const s = useSettingsStore()

if (s.flags.newDashboard) {
  // Cargar nuevo dashboard
}
```

---

## 9. Añadir un Nuevo Endpoint

Ejemplo: `VITE_NOTIF_API`

1. Agregar en `.env.development` / staging / production:
   ```
   VITE_NOTIF_API=https://notifications.example.com/api/
   ```
2. Inyectar como constante opcional (solo si quieres compile-time define) en `vite.config.ts`:
   ```ts
   define: {
     __NOTIF_API__: JSON.stringify(env.VITE_NOTIF_API || ''),
     // ...
   }
   ```
3. Extender `env.d.ts` si añades una constante `__NOTIF_API__`.
4. Adaptar `src/config/env.ts`:
   ```ts
   const notifApi = withTrailingSlash(resolvedOr(raw.VITE_NOTIF_API, ''))
   export const ENV = { ...prev, notifApi }
   ```

---

## 10. Overrides Locales

Usa `.env.local` para variables específicas de tu máquina (no versionadas).  
Ejemplo de `.env.local` (copiado desde `.env.local.example`):

```
VITE_API_BASE=http://127.0.0.1:5001/api/
VITE_LOG_LEVEL=debug
VITE_FEATURE_AUDIT_LOG=true
```

---

## 11. Construcciones por Modo

| Acción                                   | Comando                                   |
|------------------------------------------|-------------------------------------------|
| Desarrollo                               | `npm run dev`                             |
| Build staging                            | `npm run build --mode staging`            |
| Build producción                         | `npm run build --mode production`         |
| Previsualizar build (tras build)         | `npm run preview`                         |

---

## 12. Validación Rápida

En consola (solo desarrollo):
```ts
console.table(import.meta.env)
```

Inspeccionar warnings que `src/config/env.ts` podría imprimir (solo `isDev`).

---

## 13. Migración / Limpieza

Si cambias el nombre de una variable:
1. Busca referencias (`grep` / búsqueda global).
2. Actualiza `.env.*`.
3. Ajusta `env.d.ts` (si compile-time define).
4. Ajusta `config/env.ts`.
5. Reconstruye.

---

## 14. Errores Comunes

| Problema | Causa | Solución |
|----------|-------|----------|
| `undefined` en runtime | Olvidaste prefijo `VITE_` | Renombra a `VITE_TU_VAR` |
| Diferencias entre entornos | Falta en `.env.staging` | Copia valor desde dev y adapta |
| URL concatenada incorrecta | Falta `/` final | Asegura trailing slash o usa helper existente |
| Flag siempre `false` | Valor distinto a `true` | Usa exactamente `true` (case-insensitive parse) |

---

## 15. Checklist al Añadir una Variable

1. ¿Debe estar accesible en el cliente?  
   - Sí → prefijo `VITE_`
   - No → manejarla en backend / inyectar sin prefijo sólo si compile-time.
2. Añadir a `.env.*`.
3. Normalizar / validar en `config/env.ts` si es recurrente.
4. (Opcional) Añadir tipado / docstring si es relevante.
5. Probar con un build del modo objetivo.

---

## 16. Relación con Eliminación de Dark Mode

Tras limpiar soporte de tema oscuro, no quedó dependencia en `VITE_` para toggling de tema. Si en el futuro se reintroduce:
- Mantener variable neutral (`VITE_ENABLE_DARK_MODE=true/false`).
- No mezclar con preferencias persistidas de usuario si el objetivo es un modo fijo por despliegue.

---

## 17. Próximos Pasos Recomendados

- Integrar validaciones más estrictas (ej. esquema con Zod) en `config/env.ts`.
- Añadir script de verificación CI que falle si faltan variables críticas en producción.
- Documentar en README un resumen (puedo generarlo si lo pides).

---

## 18. FAQ Rápido

**¿Puedo usar `process.env`?**  
No directamente en el frontend con Vite; usa `import.meta.env`.

**¿Cómo oculto secretos?**  
No los pongas en variables con prefijo `VITE_`. Maneja esos valores en el backend.

**¿Cómo pruebo un flag sin rebuild completo?**  
Si depende de `VITE_`, necesitas rebuild. Para flags dinámicas, considera almacenarlas en backend y pedirlas tras login.

---

## 19. Ejemplo Compacto de Consumo

```ts
import { ENV } from '@/config/env'

async function fetchUsers() {
  const res = await fetch(`${ENV.apiBase}users`)
  if (!res.ok) throw new Error('Error fetch users')
  return res.json()
}

if (ENV.flags.auditLog) {
  console.info('[audit] Acción X registrada')
}
```

---

¿Necesitas ampliar esto (ej. integración CI/CD, secretos externos, multi-región)? Pídelo y se agrega una sección adicional.

Fin.
