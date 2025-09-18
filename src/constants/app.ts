/**
 * Constantes globales de la aplicación.
 *
 * Centraliza nombre, versión y metadatos simples utilizados en layout (header/footer),
 * popovers, logs, etc. Si existen variables de entorno definidas con prefijo VITE_,
 * se usan como override en build time (Vite inyecta import.meta.env.*).
 *
 * Para definirlas en un .env:
 *   VITE_APP_NAME="MiAplicacion"
 *   VITE_APP_VERSION="1.2.3"
 *   VITE_APP_CONTACT="contacto@example.com"
 *
 * Nota: Estos valores son estáticos tras el build; cambios en runtime requieren recargar.
 */

const ENV = (import.meta as any).env || {}

// Nombre comercial de la aplicación (fallback si no está definido en .env)
export const APP_NAME: string = ENV.VITE_APP_NAME ?? 'MiAplicacion'

// Versión semántica (puede venir de package.json expuesta como env en un paso de build)
export const APP_VERSION: string = ENV.VITE_APP_VERSION ?? '1.0.0'

// Email de contacto / soporte
export const APP_CONTACT_EMAIL: string = ENV.VITE_APP_CONTACT ?? 'contacto@example.com'

// Año (dinámico) para copyright
export const APP_COPYRIGHT_YEAR: number = new Date().getFullYear()

// Cadena completa de copyright
export const APP_COPYRIGHT: string = `© ${APP_COPYRIGHT_YEAR} ${APP_NAME}. Todos los derechos reservados.`

// Firma corta para logs / encabezados
export function formatAppSignature(): string {
  return `${APP_NAME} v${APP_VERSION}`
}

// Objeto agrupado (útil para inyección / provide)
export const AppMeta = Object.freeze({
  name: APP_NAME,
  version: APP_VERSION,
  contact: APP_CONTACT_EMAIL,
  copyright: APP_COPYRIGHT,
  year: APP_COPYRIGHT_YEAR,
  signature: formatAppSignature(),
})

export type AppMetaShape = typeof AppMeta
