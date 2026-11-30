import { createClient } from '@supabase/supabase-js';
import { AppReview, normalizeReviewRow } from '@/lib/reviews';

export interface HomeReviewsSummary {
  totalCount: number;
  averageRating: number;
  featured: AppReview[];
}

const EMPTY_REVIEWS_SUMMARY: HomeReviewsSummary = {
  totalCount: 0,
  averageRating: 5,
  featured: [],
};

/**
 * Carga en el servidor el resumen y las mejores reseñas reales de `product_reviews`
 * para mostrarlas en la Home (sin hardcodear cifras ni testimonios).
 */
export async function getHomeReviews(limit = 6): Promise<HomeReviewsSummary> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return EMPTY_REVIEWS_SUMMARY;
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false },
    });

    // Intentamos traer el nombre/modelo del producto asociado para el pie de cada tarjeta
    let { data, error } = await supabase
      .from('product_reviews')
      .select('*, products(name, model)')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      // Fallback sin join si no hay FK o RLS en la relación
      const fallback = await supabase
        .from('product_reviews')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      data = fallback.data;
      error = fallback.error;
    }

    if (error || !data || data.length === 0) {
      return EMPTY_REVIEWS_SUMMARY;
    }

    const normalized = data
      .map(normalizeReviewRow)
      .filter((r) => r.comment && r.comment.trim().length > 0);

    if (normalized.length === 0) {
      return EMPTY_REVIEWS_SUMMARY;
    }

    const totalCount = normalized.length;
    const sum = normalized.reduce((acc, r) => acc + r.rating, 0);
    const averageRating = Math.round((sum / totalCount) * 10) / 10;

    // Priorizamos reseñas con foto real + 5 estrellas + más recientes
    const sorted = [...normalized].sort((a, b) => {
      const aHasPhoto = a.images.length > 0 ? 1 : 0;
      const bHasPhoto = b.images.length > 0 ? 1 : 0;
      if (aHasPhoto !== bHasPhoto) return bHasPhoto - aHasPhoto;
      if (a.rating !== b.rating) return b.rating - a.rating;
      return 0;
    });

    return {
      totalCount,
      averageRating,
      featured: sorted.slice(0, limit),
    };
  } catch {
    return EMPTY_REVIEWS_SUMMARY;
  }
}
