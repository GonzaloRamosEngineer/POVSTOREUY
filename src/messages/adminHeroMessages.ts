export const adminHeroMessages = {
  auth: {
    missingToken: 'Falta el token de autenticación.',
    invalidToken: 'Sesión inválida o expirada. Volvé a iniciar sesión.',
    adminRequired: 'Se requieren permisos de administrador.',
  },
  validation: {
    invalidBody: 'El formato de los datos enviados no es válido.',
    invalidMediaType: 'El tipo de fondo debe ser "image" o "video".',
    invalidMediaUrl: 'Ingresá una URL válida (https://...) o subí un archivo.',
    titleRequired: 'El título principal es obligatorio (máximo 100 caracteres).',
    subtitleRequired: 'El subtítulo es obligatorio (máximo 180 caracteres).',
    ctaRequired: 'El texto del botón es obligatorio (máximo 40 caracteres).',
    invalidOverlay: 'La opacidad del fondo debe estar entre 0.1 y 0.85.',
  },
  upload: {
    missingFile: 'No se recibió ningún archivo.',
    unsupportedType: 'Formato no soportado. Subí una imagen (JPG, PNG, WebP) o un video (MP4, WebM).',
    imageTooLarge: 'La imagen supera el máximo permitido (15 MB).',
    videoTooLarge: 'El video supera el máximo permitido (25 MB). Comprimilo antes de subirlo para que cargue rápido en celular.',
    storageError: 'No se pudo subir el archivo a Storage.',
  },
  persistence: {
    tableMissing: 'La tabla site_settings todavía no existe en Supabase. Ejecutá la migración migrations/20261126_site_hero_settings.sql en Supabase Studio.',
    saveError: 'No se pudo guardar la configuración del banner.',
    saved: 'Banner actualizado. Ya está visible en la tienda.',
  },
};
