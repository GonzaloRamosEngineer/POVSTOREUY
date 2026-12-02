import { createClient } from '@supabase/supabase-js';
import { notFound } from 'next/navigation';

// --- COMPONENTES DEL PRODUCTO ---
import ProductDetailsInteractive from '@/app/product-details/components/ProductDetailsInteractive';
import ProductTabsSection from '@/app/product-details/components/ProductTabsSection';
import ProductRelatedSection from '@/app/product-details/components/ProductRelatedSection';
import type { StoryBlock } from '@/app/product-details/components/DynamicStoryRenderer';

// --- UTILIDADES Y TIPOS ---
import { normalizeReviewRow } from '@/lib/reviews';

export const dynamic = 'force-dynamic';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ pack?: string | string[] }>;
};

function cleanMarkdown(text: string | null) {
  if (!text) return '';
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/#+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 160);
}

const isUUID = (str: string) => {
  const regexExp = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return regexExp.test(str);
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;

  let query = supabase.from('products').select('name, description, image_url, slug');
  if (isUUID(slug)) {
    query = query.eq('id', slug);
  } else {
    query = query.eq('slug', slug);
  }

  const { data: product } = await query.single();

  if (!product) return { title: 'Producto no encontrado' };

  const description = cleanMarkdown(product.description);
  const title = `${product.name} · POV Store Uruguay`;
  const url = `https://povstore.uy/products/${product.slug || slug}`;
  const image = product.image_url || undefined;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      siteName: 'POV Store Uruguay',
      locale: 'es_UY',
      url,
      title,
      description,
      images: image
        ? [{ url: image, width: 1024, height: 1024, alt: product.name }]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const rawPack = resolvedSearchParams?.pack;
  const initialPackId =
    typeof rawPack === 'string' ? rawPack : Array.isArray(rawPack) ? rawPack[0] || null : null;

  let productQuery = supabase.from('products').select('*');
  if (isUUID(slug)) {
    productQuery = productQuery.eq('id', slug);
  } else {
    productQuery = productQuery.eq('slug', slug);
  }

  const [{ data: product }] = await Promise.all([productQuery.single()]);

  if (!product) notFound();

  const { data: reviewsData, error: reviewsError } = await supabase
    .from('product_reviews')
    .select('*')
    .eq('product_id', product.id)
    .order('created_at', { ascending: false });

  if (reviewsError) {
    console.error('Error fetching product reviews:', reviewsError);
  }

  const reviews = (reviewsData || []).map(normalizeReviewRow);
  const totalReviewsCount = reviews.length;
  const averageRatingValue =
    totalReviewsCount > 0
      ? reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviewsCount
      : 5.0;

  const formattedGallery = [
    {
      id: 'main',
      url: product.image_url,
      alt: product.name,
      type: 'image' as const,
    },
    ...(product.gallery || []).map((url: string, i: number) => ({
      id: `gal-${i}`,
      url,
      alt: `${product.name} ${i}`,
      type: 'image' as const,
    })),
  ];

  return (
    <div className="min-h-screen bg-[#F9F9F9] overflow-x-clip">
      {/* ✅ NO renderizamos Header acá porque ya viene desde layout.tsx */}
      <main className="pt-0">
        <section id="overview">
          <ProductDetailsInteractive
            productInitial={
              {
                ...product,
                resumen: product.tagline || '',
                rating: averageRatingValue,
                review_count: totalReviewsCount,
              } as any
            }
            galleryInitial={formattedGallery}
            initialPackId={initialPackId}
          />
        </section>

        <ProductTabsSection
          description={product.description}
          features={product.features}
          storyContent={(product.story_content as unknown as StoryBlock[]) || null}
          techSpecs={product.tech_specs}
          reviews={reviews}
          faqs={product.faq_content}
        />

        <ProductRelatedSection currentProductId={product.id} />
      </main>
    </div>
  );
}