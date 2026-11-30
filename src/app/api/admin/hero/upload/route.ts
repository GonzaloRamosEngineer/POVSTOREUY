import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { adminHeroMessages } from '@/messages/adminHeroMessages';
import { optimizeHeroImage } from '@/lib/hero/optimizeHeroImage';

export const dynamic = 'force-dynamic';

const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB raw input
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB video limit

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
  const { auth } = adminHeroMessages;
  const token = getBearerToken(req);
  if (!token) return { ok: false as const, res: json(401, { error: auth.missingToken }) };

  const supabase = getSupabaseAdmin();
  const { data: userData, error: uErr } = await supabase.auth.getUser(token);
  const user = userData?.user;
  if (uErr || !user) return { ok: false as const, res: json(401, { error: auth.invalidToken }) };

  const { data: profile, error: pErr } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (pErr || !profile || profile.role !== 'admin') {
    return { ok: false as const, res: json(403, { error: auth.adminRequired }) };
  }

  return { ok: true as const, supabase };
}

export async function POST(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.res;

  const { upload } = adminHeroMessages;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return json(400, { error: upload.missingFile });
  }

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return json(400, { error: upload.missingFile });
  }

  const mime = (file.type || '').toLowerCase();
  const isImage = Boolean(IMAGE_MIME_TO_EXT[mime]);
  const isVideo = Boolean(VIDEO_MIME_TO_EXT[mime]);

  if (!isImage && !isVideo) {
    return json(400, { error: upload.unsupportedType });
  }

  if (isImage && file.size > MAX_IMAGE_BYTES) {
    return json(400, { error: upload.imageTooLarge });
  }

  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    return json(400, { error: upload.videoTooLarge });
  }

  const originalBytes = new Uint8Array(await file.arrayBuffer());
  let bytesToUpload: Uint8Array = originalBytes;
  let contentType = mime;
  let ext = isImage ? IMAGE_MIME_TO_EXT[mime] : VIDEO_MIME_TO_EXT[mime];

  if (isImage) {
    const optimized = await optimizeHeroImage(originalBytes, mime);
    if (optimized) {
      bytesToUpload = optimized.bytes;
      contentType = optimized.mime;
      ext = optimized.extension;
    }
  }

  const objectPath = `hero/${randomUUID()}.${ext}`;
  const { error: uploadError } = await gate.supabase.storage
    .from('media')
    .upload(objectPath, bytesToUpload, {
      contentType,
      upsert: false,
      cacheControl: '31536000',
    });

  if (uploadError) {
    return json(500, {
      error: upload.storageError,
      details: uploadError.message,
    });
  }

  const { data: publicUrlData } = gate.supabase.storage
    .from('media')
    .getPublicUrl(objectPath);

  return json(200, {
    ok: true,
    mediaType: isImage ? 'image' : 'video',
    mediaUrl: publicUrlData.publicUrl,
    sizeBytes: bytesToUpload.byteLength,
    originalSizeBytes: originalBytes.byteLength,
  });
}
