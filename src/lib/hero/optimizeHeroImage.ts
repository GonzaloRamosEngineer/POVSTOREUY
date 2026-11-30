import sharp from 'sharp';

const MAX_SIDE = 1600;
const QUALITY = 82;

export interface OptimizedHeroImage {
  bytes: Uint8Array;
  mime: 'image/jpeg';
  extension: 'jpg';
}

/**
 * Optimiza imágenes del hero antes de subirlas a Supabase Storage:
 * lado mayor 1600 px sin recortar, JPEG q82 (~150 KB).
 */
export async function optimizeHeroImage(
  input: Uint8Array,
  originalMime: string
): Promise<OptimizedHeroImage | null> {
  try {
    const output = await sharp(input, { failOn: 'none' })
      .rotate()
      .resize({
        width: MAX_SIDE,
        height: MAX_SIDE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .flatten({ background: '#000000' })
      .jpeg({ quality: QUALITY, mozjpeg: true })
      .toBuffer();

    if (originalMime === 'image/jpeg' && output.byteLength >= input.byteLength) {
      return null;
    }

    return {
      bytes: new Uint8Array(output),
      mime: 'image/jpeg',
      extension: 'jpg',
    };
  } catch {
    return null;
  }
}
