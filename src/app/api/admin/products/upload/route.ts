import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB entrada cruda
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB video
const MAX_SIDE = 1600;
const JPEG_QUALITY = 82;

const IMAGE_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const VIDEO_MIME_TO_EXT: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

function json(status: number, body: unknown) {
  return NextResponse.json(body, { status });
}

function getBearerToken(req: Request) {
  const h = req.headers.get('authorization') || '';
  if (!h.toLowerCase().startsWith('bearer ')) return null;
  return h.slice(7).trim();
}

async function requireAdmin(req: Request) {
  const token = getBearerToken(req);
  if (!token) return { ok: false as const, res: json(401, { error: 'Falta token de sesión admin.' }) };

  const supabase = getSupabaseAdmin();
  const { data: userData, error: uErr } = await supabase.auth.getUser(token);
  const user = userData?.user;
  if (uErr || !user) {
    return { ok: false as const, res: json(401, { error: 'Sesión admin inválida o expirada.' }) };
  }

  const { data: profile, error: pErr } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (pErr || !profile || profile.role !== 'admin') {
    return { ok: false as const, res: json(403, { error: 'Requiere permisos de administrador.' }) };
  }

  return { ok: true as const, supabase };
}

/**
 * Optimiza imágenes de productos/kits antes de subirlas a Supabase Storage:
 * lado mayor 1600 px sin recortar, fondo blanco (para PNGs transparentes),
 * JPEG mozjpeg q82 (~100-180 KB), nombre inmutable UUID, cache 1 año.
 */
async function optimizeProductImage(input: Uint8Array, originalMime: string) {
  try {
    const output = await sharp(input, { failOn: 'none' })
      .rotate()
      .resize({
        width: MAX_SIDE,
        height: MAX_SIDE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .flatten({ background: '#FFFFFF' })
      .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
      .toBuffer();

    if (originalMime === 'image/jpeg' && output.byteLength >= input.byteLength) {
      return null;
    }

    return {
      bytes: new Uint8Array(output),
      mime: 'image/jpeg' as const,
      extension: 'jpg' as const,
    };
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.res;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return json(400, { error: 'No se recibió ningún archivo.' });
  }

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return json(400, { error: 'No se recibió ningún archivo.' });
  }

  const mime = (file.type || '').toLowerCase();
  const isImage = Boolean(IMAGE_MIME_TO_EXT[mime]);
  const isVideo = Boolean(VIDEO_MIME_TO_EXT[mime]);

  if (!isImage && !isVideo) {
    return json(400, { error: 'Formato no soportado. Usá JPG, PNG, WebP o video MP4/WebM.' });
  }

  if (isImage && file.size > MAX_IMAGE_BYTES) {
    return json(400, { error: 'La imagen supera el máximo permitido (15 MB).' });
  }

  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    return json(400, { error: 'El video supera el máximo permitido (25 MB).' });
  }

  const originalBytes = new Uint8Array(await file.arrayBuffer());
  let uploadBytes: Uint8Array = originalBytes;
  let uploadMime = mime;
  let ext = isImage ? IMAGE_MIME_TO_EXT[mime] : VIDEO_MIME_TO_EXT[mime];
  let optimized = false;

  if (isImage) {
    const opt = await optimizeProductImage(originalBytes, mime);
    if (opt) {
      uploadBytes = opt.bytes;
      uploadMime = opt.mime;
      ext = opt.extension;
      optimized = true;
    }
  }

  const path = `${randomUUID()}.${ext}`;
  const { error: upErr } = await gate.supabase.storage
    .from('products')
    .upload(path, uploadBytes, {
      contentType: uploadMime,
      cacheControl: '31536000',
      upsert: false,
    });

  if (upErr) {
    console.error('[admin/products/upload] Storage upload error:', upErr.message);
    return json(500, { error: 'Error subiendo archivo a Storage.' });
  }

  const { data } = gate.supabase.storage.from('products').getPublicUrl(path);

  return json(200, {
    ok: true,
    url: data.publicUrl,
    optimized,
    originalBytes: originalBytes.byteLength,
    finalBytes: uploadBytes.byteLength,
  });
}
