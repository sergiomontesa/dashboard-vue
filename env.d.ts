/// <reference types="vite/client" />
/**
 * Declaraciones globales para soportar importaciones de archivos .vue
 * y añadir tipado a variables de entorno de Vite.
 */

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  // eslint-disable-next-line @typescript-eslint/ban-types
  const component: DefineComponent<{}, {}, any>
  export default component
}

interface ImportMetaEnv {
  /**

   * (Deprecated) URL base antigua de la API. Preferir VITE_API_BASE.
   */
  readonly VITE_API_BASE_URL?: string

  /**

   * Base pública (ruta) en la que se sirve la SPA. (Ej: /, /staging/)
   */
  readonly VITE_BASE_URL?: string

  /**
   * Endpoint base principal para la API (ej: https://dev-api.example.com)
   */
  readonly VITE_API_BASE?: string

  /**
   * Endpoint del servicio de autenticación (si está separado)
   */
  readonly VITE_AUTH_API?: string

  /**
   * Endpoint para analítica / telemetría
   */
  readonly VITE_ANALYTICS_API?: string

  /**
   * Versión de la aplicación inyectada en build (ej: 1.0.0)

   */

  readonly VITE_APP_VERSION?: string

  /**

   * Ejemplo de feature flag (añade las que necesites)
   * readonly VITE_FEATURE_FLAG_X?: string;

   */

  // readonly VITE_FEATURE_FLAG_X?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/**
 * Constantes inyectadas en tiempo de build mediante define() en Vite.
 * No llevan el prefijo VITE_ porque no se exponen dinámicamente, se "tree-shakean".
 */
declare const __APP_ENV__: string | undefined
declare const __API_BASE__: string | undefined
declare const __AUTH_API__: string | undefined
declare const __ANALYTICS_API__: string | undefined
