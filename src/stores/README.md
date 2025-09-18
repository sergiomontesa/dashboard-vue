# Pinia Stores

Este directorio contiene los stores globales de estado de la aplicación basados en
**Pinia**.

Actualmente incluye:

| Store              | Archivo       | Responsabilidad Principal                                           |
| ------------------ | ------------- | ------------------------------------------------------------------- |
| `useUserStore`     | `user.ts`     | Autenticación, perfil de usuario y sesión                           |
| `useSettingsStore` | `settings.ts` | Preferencias de UI (tema, idioma, densidad, layout) + feature flags |

---

## 1. Registro de Pinia

Pinia ya se inicializa en `src/main.ts`:

```ts
import { createPinia } from 'pinia';

const app = createApp(App);
app.use(createPinia());
```

No necesitas hacer nada extra para empezar a usar los stores.

---

## 2. Store: `useUserStore`

Responsable de:

- Estado de autenticación (`token`, `profile`, `status`)
- Persistencia básica en `localStorage`
- Acciones para `login`, `logout`, actualización optimista de perfil y refresh
- Control de concurrencia (evita dobles llamados simultáneos a login/refresh/update)
- Getters derivados (`isAuthenticated`, `displayName`, `initials`)

### Ejemplo de uso

```ts
import { useUserStore } from '@/stores/user';

const user = useUserStore();

if (!user.isAuthenticated) {
  await user.login({ email: 'dev@example.com', password: 'secret' });
}

console.log(user.displayName, user.initials);

await user.updateProfile({ name: 'Nuevo Nombre' }, true); // persistir remoto (simulado)
await user.refreshProfile(); // revalida datos (simulado)
```

### Puntos clave

| Aspecto               | Detalle                                                       |
| --------------------- | ------------------------------------------------------------- |
| Persistencia          | `localStorage` (`user:token`, `user:profile`)                 |
| Concurrencia          | Promesas guardadas en `_inFlight` (evita llamadas duplicadas) |
| Simulación en dev     | Endpoints no existentes se simulan si `import.meta.env.DEV`   |
| Seguridad (TODO real) | Usar cookies seguras / refresh tokens en producción           |

---

## 3. Store: `useSettingsStore`

Gestiona:

- Preferencias del usuario (tema, idioma, densidad, formato fechas, colapso sidebar, etc.)
- Feature flags compiladas desde variables `VITE_FEATURE_*`
- Overrides locales para flags (útil para testing / debugging)
- Persistencia (un único blob en `localStorage`: `app:settings:v1`)
- Sincronización (placeholder) para futura integración con backend

### Acceso básico

```ts
import { useSettingsStore } from '@/stores/settings';

const settings = useSettingsStore();

settings.setTheme('dark');
settings.toggleSidebarCollapse();
settings.setDensity('compact');

if (settings.isFeatureEnabled('newDashboard')) {
  // activar la nueva UI
}
```

### Overrides de flags

```ts
// Forzar habilitar algo experimental aunque venga apagado por entorno
settings.overrideFlag('auditLog', true);

// Revertir un override
settings.clearFlagOverride('auditLog');

// Reiniciar todos los overrides
settings.resetAllOverrides();
```

### Preferencias soportadas

| Preferencia        | Valores                     | Propósito           |
| ------------------ | --------------------------- | ------------------- |
| `theme`            | `light` / `dark` / `system` | Tema visual         |
| `language`         | Ej: `es-ES`, `en-US`        | Localización futura |
| `density`          | `comfortable` / `compact`   | Densidad UI         |
| `sidebarCollapsed` | boolean                     | Layout / responsive |
| `experimentalUi`   | boolean                     | Pruebas visuales    |
| `dateFormat`       | `locale` / `iso`            | Formato de fechas   |

### Feature Flags actuales

Declaradas en `.env.*` (o `.env.example`):

| Flag           | Variable entorno             | Fallback |
| -------------- | ---------------------------- | -------- |
| `auditLog`     | `VITE_FEATURE_AUDIT_LOG`     | `false`  |
| `newDashboard` | `VITE_FEATURE_NEW_DASHBOARD` | `true`   |

Se parsean aceptando valores: `1, true, yes, on, enabled` (case-insensitive).

---

## 4. Buenas Prácticas

### a. Uso en Componentes

Siempre llama al store dentro de `setup()` o de un método/composable ejecutado dentro del
ciclo de composición:

```ts
const user = useUserStore();
const settings = useSettingsStore();
```

### b. Evita Lógica de Dominio Pesada en Componentes

Si necesitas una nueva operación reutilizable (ej. “activar modo auditoría y recargar
perfil”):

1. Añade una acción nueva en el store correspondiente.
2. O crea un composable en `src/composables/useX.ts` que orqueste múltiples stores.

### c. Concurrencia

El store `user` ya evita condiciones de carrera. Si añades nuevas acciones asíncronas
largas, considera seguir el mismo patrón:

```ts
if (internalPromiseRef) return internalPromiseRef;
internalPromiseRef = (async () => {
  /* ... */
})();
return internalPromiseRef;
```

### d. Persistencia

Si expandes la persistencia:

- Agrupa claves (no inundes localStorage).
- Versiona (ej. `app:settings:v2`) si cambias el shape.
- Implementa migraciones simples dentro del loader.

### e. Tipos

Tipos importantes:

- `UserProfile` en `user.ts`
- `UserPreferences` y `FeatureFlags` en `settings.ts`

Extiende sin romper: añade campos opcionales (`?`) primero y luego formaliza.

---

## 5. Añadir un Nuevo Store

Guía rápida para crear `src/stores/notifications.ts`:

```ts
import { defineStore } from 'pinia';

interface Notification {
  id: string;
  type: 'info' | 'success' | 'error';
  message: string;
  createdAt: number;
  ttl?: number;
}

export const useNotificationsStore = defineStore('notifications', () => {
  const list = ref<Notification[]>([]);

  function push(n: Omit<Notification, 'id' | 'createdAt'>) {
    list.value.push({
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      ...n,
    });
  }

  function remove(id: string) {
    list.value = list.value.filter((n) => n.id !== id);
  }

  function pruneExpired() {
    const now = Date.now();
    list.value = list.value.filter((n) => !n.ttl || now - n.createdAt < n.ttl);
  }

  return { list, push, remove, pruneExpired };
});
```

No olvides:

- Nombrar el store con prefijo `use...Store`.
- Darle un `id` único y estable como primer argumento del `defineStore`.
- Exportar la función directamente.

---

## 6. Integración con API

Los stores actuales usan `fetch` directo y helpers (`buildApiUrl`). Si agregas lógica más
compleja:

- Centraliza clientes HTTP en `src/services/`.
- Mantén los stores “finos”: orquestan, no implementan networking complejo.
- Retorna promesas claras y tipadas.

---

## 7. Testing (Futuro)

Cuando agregues Vitest:

```ts
import { setActivePinia, createPinia } from 'pinia';

beforeEach(() => {
  setActivePinia(createPinia());
});

test('login flow', async () => {
  const user = useUserStore();
  await user.login({ email: 'a@b.co', password: 'x' });
  expect(user.isAuthenticated).toBe(true);
});
```

---

## 8. Checklist Rápido de Calidad

| Ítem                                                     | Revisar   |
| -------------------------------------------------------- | --------- |
| ¿El store tiene `defineStore('id', ...)` con ID estable? | ✅        |
| ¿Acciones asíncronas manejan errores?                    | ✅        |
| ¿Concurrencia controlada en llamadas repetibles?         | ✅ (user) |
| ¿Persistencia limitada / agrupada?                       | ✅        |
| ¿Se exponen getters derivados útiles?                    | ✅        |
| ¿No hay dependencias circulares?                         | ✅        |
| ¿Flags se evalúan de forma consistente?                  | ✅        |

---

## 9. Preguntas Frecuentes

**P: “¿Dónde coloco lógica que combina varios stores?”**  
R: Usa un composable (`src/composables/useXYZ.ts`). Evita que un store importe a otro
directamente si no es estrictamente necesario.

**P: “¿Puedo usar provide/inject con stores?”**  
R: No es necesario. Pinia ya expone un contenedor reactivo global dentro de la app.

**P: “¿Cómo limpio todo el estado al cerrar sesión?”**  
R: Llama a `user.logout()` y (si procede) resetea otros stores manualmente con acciones
`reset()` que tú definas.

---

## 10. Próximos pasos sugeridos

- [ ] Añadir un `notifications` store (ejemplo arriba).
- [ ] Añadir un `tsconfig.eslint.json` para mejorar performance del lint.
- [ ] Centralizar cliente HTTP avanzado (con retries/global error mapping).
- [ ] Tests unitarios de `login`, `overrideFlag`, `updateProfile`.

---

¿Necesitas que prepare un tercer store (ej. notificaciones o permisos) o ejemplos con
testing? Pídelo y lo agrego.

¡Listo para escalar! 🚀
