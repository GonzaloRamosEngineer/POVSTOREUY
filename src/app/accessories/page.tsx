'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import ProductCard, { ProductCardProps } from '@/app/homepage/components/ProductCard';
import { useCampaign } from '@/components/campaign/CampaignProvider';
import { readCart, upsertCartItem, incrementItem } from '@/lib/cart';

export default function AccessoriesStore() {
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const { preset: campaignPreset } = useCampaign();
  const [accessories, setAccessories] = useState<ProductCardProps[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadAccessories = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from('products')
        .select(
          'id, slug, name, model, price, original_price, cash_price, card_price, image_url, stock_count, badge, is_active, features'
        )
        .eq('is_active', true)
        .eq('is_accessory', true)
        .order('price', { ascending: true });

      if (!mounted) return;
      if (error) {
        console.error(error);
        setLoading(false);
        return;
      }

      const mapped: ProductCardProps[] = (data ?? []).map((p: any) => {
        const safeSlug = p.slug && p.slug.trim() !== '' ? p.slug : p.id;
        return {
          id: p.id,
          slug: safeSlug,
          name: p.name,
          price: Number(p.price),
          originalPrice: p.original_price != null ? Number(p.original_price) : undefined,
          cashPrice: p.cash_price != null ? Number(p.cash_price) : null,
          cardPrice: p.card_price != null ? Number(p.card_price) : null,
          image: p.image_url,
          alt: `${p.name} ${p.model ?? ''}`.trim(),
          stockCount: Math.max(0, Number(p.stock_count ?? 0)),
          badge: p.badge ?? undefined,
          features: Array.isArray(p.features) ? (p.features as string[]) : [],
        };
      });

      setAccessories(mapped);
      setLoading(false);
    };

    loadAccessories();
    return () => {
      mounted = false;
    };
  }, [supabase]);

  const handleAddToCart = (productId: string, quantity = 1) => {
    const product = accessories.find((p) => p.id === productId);
    if (!product || product.stockCount <= 0) return;

    const currentCart = readCart();
    const existing = currentCart.find((item) => item.id === product.id);
    const qtyToAdd = Math.max(1, quantity);

    if (existing) {
      for (let i = 0; i < qtyToAdd; i++) {
        incrementItem(product.id, product.stockCount);
      }
    } else {
      upsertCartItem({
        id: product.id,
        name: product.name,
        model: product.slug,
        price: product.price,
        cash_price: product.cashPrice ?? null,
        card_price: product.cardPrice ?? null,
        quantity: Math.min(qtyToAdd, product.stockCount),
        image: product.image,
        alt: product.alt,
        stock: product.stockCount,
      });
    }

    window.dispatchEvent(new Event('cart-updated'));
    window.dispatchEvent(new Event('open-cart-drawer'));
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] font-sans pb-16">
      {/* Encabezado editorial POV */}
      <div className="bg-white border-b border-neutral-200/80 py-8 sm:py-11 px-4">
        <div className="max-w-6xl mx-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-neutral-900 transition-colors mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver al inicio</span>
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span
                  className={`w-5 h-0.5 rounded-full ${campaignPreset.accentBgClass}`}
                  aria-hidden="true"
                />
                <span
                  className={`text-[11px] font-extrabold uppercase tracking-[0.14em] ${campaignPreset.accentTextClass}`}
                >
                  Ecosistema POV
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-heading font-black uppercase tracking-tight text-neutral-900 leading-none">
                Accesorios{' '}
                <span className={`italic ${campaignPreset.accentTextClass}`}>Originales</span>
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500 mt-2 max-w-2xl">
                Soportes, micrófonos, arneses y memorias compatibles con tu SJCAM. Envío gratis a
                todo Uruguay desde $U 2.000.
              </p>
            </div>

            {!loading && accessories.length > 0 && (
              <span className="text-xs font-semibold text-neutral-400 self-start sm:self-auto">
                {accessories.length}{' '}
                {accessories.length === 1 ? 'producto disponible' : 'productos disponibles'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Grilla unificada con ProductCard */}
      <div className="max-w-6xl mx-auto px-4 mt-8">
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-neutral-200 overflow-hidden"
              >
                <div className="aspect-square bg-neutral-200" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 bg-neutral-200 rounded w-3/4 mx-auto" />
                  <div className="h-6 bg-neutral-200 rounded w-1/2 mx-auto" />
                  <div className="h-9 bg-neutral-200 rounded-xl mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : accessories.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center text-sm text-neutral-500 font-medium">
            Aún no hay accesorios publicados.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {accessories.map((item) => (
              <ProductCard key={item.id} {...item} onAddToCart={handleAddToCart} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
