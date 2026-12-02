'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import HeroSection from './HeroSection';
import ActivitiesSection from './ActivitiesSection';
import KitCarouselSection from './KitCarouselSection';
import WatchHowItRecordsSection from './WatchHowItRecordsSection';
import HomeReviewsSection from './HomeReviewsSection';
import { DEFAULT_HERO_CONFIG, HeroConfig } from '@/lib/hero/heroConfig';
import type { HomeReviewsSummary } from '@/lib/reviews/getHomeReviews';
import { Landmark, Star } from 'lucide-react';
import Icon from '@/components/ui/AppIcon';
import { resolvePriceTiers } from '@/lib/pricing/priceTiers';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import { computePackEffectiveStock, buildProductsLookup } from '@/lib/packs/computePackStock';

// Helper del carrito
import {
  readCart,
  upsertCartItem,
  incrementItem,
} from '@/lib/cart';

interface Product {
  id: string;
  slug: string;
  parentSlug?: string;
  parentName?: string;
  name: string;
  description: string; 
  price: number;
  originalPrice?: number;
  cashPrice?: number | null;
  cardPrice?: number | null;
  image: string;
  alt: string;
  features: string[];
  stockCount: number;
  badge?: string;
  is_outlet?: boolean;
  is_accessory?: boolean;
}

interface KitGroup {
  slug: string;
  title: string;
  subtitle: string;
  viewAllHref: string;
  items: Product[];
}

function normalizeFeatures(v: unknown): string[] {
  if (Array.isArray(v)) return v.filter(Boolean).map(String);
  if (typeof v === 'string') {
    try {
      const parsed = JSON.parse(v);
      if (Array.isArray(parsed)) return parsed.filter(Boolean).map(String);
    } catch {}
  }
  return [];
}

interface HomepageInteractiveProps {
  initialHeroConfig?: HeroConfig;
  initialReviews?: HomeReviewsSummary;
}

const HomepageInteractive = ({
  initialHeroConfig = DEFAULT_HERO_CONFIG,
  initialReviews,
}: HomepageInteractiveProps) => {
  const router = useRouter();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);

  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [isHydrated, setIsHydrated] = useState(false);

  // --- ESTADOS PARA EL CONTADOR DE OFERTAS ---
  const [mounted, setMounted] = useState(false);
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    setIsHydrated(true);
    setMounted(true);

    const calculateTimeLeft = () => {
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setHours(24, 0, 0, 0); 
      const diff = tomorrow.getTime() - now.getTime();

      return {
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      };
    };

    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let mountedData = true;
    const loadProducts = async () => {
      setLoadingProducts(true);
      
      const { data, error } = await supabase
        .from('products')
        .select('id,slug,name,model,description,price,original_price,cash_price,card_price,image_url,stock_count,features,badge,is_active,is_outlet,is_accessory,created_at,show_on_home,packs')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (!mountedData) return;
      if (error) {
        setLoadingProducts(false);
        return;
      }

      const allCards: Product[] = [];

      // Diccionario para cómputo de stock derivado de packs.
      // Incluye TODOS los productos activos (no solo show_on_home) para que kits que dependen
      // de accesorios "ocultos" en home (memorias, arneses, etc.) se calculen correctamente.
      const productsLookup = buildProductsLookup(
        (data ?? []).map((p: any) => ({
          id: p.id,
          name: p.name,
          stock_count: Number(p.stock_count ?? 0),
          is_active: p.is_active !== false,
        }))
      );

      (data ?? []).forEach((p: any) => {
        if (p.show_on_home || p.is_accessory) {
          allCards.push({
            id: p.id,
            slug: p.slug && p.slug.trim() !== '' ? p.slug : p.id,
            name: p.name,
            description: p.description || '',
            price: Number(p.price),
            originalPrice: p.original_price != null ? Number(p.original_price) : undefined,
            cashPrice: p.cash_price != null ? Number(p.cash_price) : null,
            cardPrice: p.card_price != null ? Number(p.card_price) : null,
            image: p.image_url,
            alt: `${p.name} ${p.model ?? ''}`.trim(),
            features: normalizeFeatures(p.features),
            stockCount: Math.max(0, Number(p.stock_count ?? 0)),
            badge: p.badge ?? undefined,
            is_outlet: p.is_outlet ?? false,
            is_accessory: p.is_accessory ?? false,
          });
        }

        let loadedPacks: any[] = [];
        if (typeof p.packs === 'string') {
          try { loadedPacks = JSON.parse(p.packs); } catch (e) {}
        } else if (Array.isArray(p.packs)) {
          loadedPacks = p.packs;
        }

        loadedPacks.forEach((pack) => {
          // Stock derivado: ignoramos `pack.stock` editable, calculamos desde componentes.
          const effective = computePackEffectiveStock(pack, productsLookup);
          allCards.push({
            id: `${p.id}-${pack.id}`,
            slug: `${p.slug}?pack=${pack.id}`,
            parentSlug: p.slug,
            parentName: p.name,
            name: pack.name,
            description: pack.tagline || p.description || '',
            price: Number(pack.price),
            originalPrice: pack.original_price != null ? Number(pack.original_price) : undefined,
            cashPrice: pack.cash_price != null ? Number(pack.cash_price) : null,
            cardPrice: pack.card_price != null ? Number(pack.card_price) : null,
            image: (pack.images && pack.images.length > 0) ? pack.images[0] : p.image_url,
            alt: `${p.name} ${pack.name}`,
            features: (pack.includes && pack.includes.length > 0) ? pack.includes : normalizeFeatures(p.features),
            stockCount: effective.stock,
            badge: pack.badge || 'ENVÍO GRATIS',
            is_outlet: false,
          });
        });
      });

      setProducts(allCards);
      setLoadingProducts(false);
    };

    loadProducts();
    return () => { mountedData = false; };
  }, [supabase]);

  const outletProducts = useMemo(() => 
    products.filter(p => p.is_outlet === true), 
  [products]);

  const accessoryItems = useMemo(() =>
    products.filter(p => p.is_accessory === true),
  [products]);

  const kitGroups = useMemo<KitGroup[]>(() => {
    const groupsMap = new Map<string, KitGroup>();

    products
      .filter((p) => !p.is_outlet && p.parentSlug)
      .forEach((item) => {
        const key = item.parentSlug!;
        if (!groupsMap.has(key)) {
          const isC200 = key.toLowerCase().includes('c200');
          const isC100 = key.toLowerCase().includes('c100');
          groupsMap.set(key, {
            slug: key,
            title: isC200
              ? 'Kits C200'
              : isC100
              ? 'Kits C100+'
              : `Kits ${item.parentName || ''}`.trim(),
            subtitle: isC200
              ? 'Cámara 4K con estabilizador · Listos para grabar'
              : isC100
              ? 'Mini cámara POV magnética · Ultraliviana'
              : 'Combos completos listos para grabar',
            viewAllHref: `/products/${key}`,
            items: [],
          });
        }
        groupsMap.get(key)!.items.push(item);
      });

    // Ordenamos C200 primero, luego C100+, luego cualquier otro
    return Array.from(groupsMap.values()).sort((a, b) => {
      const rank = (slug: string) =>
        slug.toLowerCase().includes('c200') ? 0 : slug.toLowerCase().includes('c100') ? 1 : 2;
      return rank(a.slug) - rank(b.slug);
    });
  }, [products]);

  const totalStock = useMemo(
    () => products.reduce((sum, p) => sum + (Number.isFinite(p.stockCount) ? p.stockCount : 0), 0),
    [products]
  );

  const handleHeroCtaClick = () => {
    const packsSection = document.getElementById('packs-section');
    if (packsSection) packsSection.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAddToCart = (productId: string, quantity = 1) => {
    if (!isHydrated) return;
    const product = products.find((p) => p.id === productId);
    if (!product || product.stockCount <= 0) return;

    const safeQty = Math.max(1, Math.min(quantity, product.stockCount));
    const m = String(product.id).match(/^([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})-(.+)$/i);
    const isPack = Boolean(m);

    upsertCartItem({
      id: isPack ? `pack::${m![1]}::${m![2]}` : product.id,
      name: product.name,
      price: product.price,
      cash_price: product.cashPrice ?? null,
      card_price: product.cardPrice ?? null,
      quantity: safeQty,
      image: product.image,
      alt: product.alt,
      stock: product.stockCount,
      ...(isPack
        ? {
            type: 'pack',
            parent_product_id: m![1],
            pack_id: m![2],
            price_preview: product.price,
          }
        : {
            type: 'product',
            product_id: product.id,
          }),
    } as any);
    window.dispatchEvent(new Event('cart-updated'));
    window.dispatchEvent(new Event('open-cart-drawer'));
  };

  return (
    <div className="bg-[#F9F9F9] text-neutral-900 font-sans">
      {/* 1. HERO SECTION */}
      <HeroSection 
        onCtaClick={handleHeroCtaClick}
        heroConfig={initialHeroConfig}
        basicStock={0} 
        proStock={0} 
      />

      {/* MICRO-SELLO DE CALIFICACIÓN REAL (clickable hacia reseñas) */}
      {initialReviews && initialReviews.totalCount > 0 && (
        <div className="w-full bg-white border-b border-neutral-200/80">
          <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-center">
            <a
              href="#reviews-section"
              className="group inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs sm:text-[13px] text-neutral-600 hover:text-neutral-900 transition-colors"
            >
              <span className="inline-flex items-center gap-0.5 text-amber-400" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-3.5 h-3.5 ${
                      star <= Math.round(initialReviews.averageRating)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-neutral-300'
                    }`}
                  />
                ))}
              </span>
              <span>
                <strong className="font-extrabold text-neutral-900">
                  {initialReviews.averageRating.toFixed(1).replace('.', ',')} de 5
                </strong>{' '}
                según {initialReviews.totalCount}{' '}
                {initialReviews.totalCount === 1
                  ? 'cliente verificado'
                  : 'clientes verificados'}{' '}
                en Uruguay
              </span>
              <span className="text-[11px] font-bold text-red-600 group-hover:underline">
                Ver opiniones ↓
              </span>
            </a>
          </div>
        </div>
      )}

      <div>
        {/* 1.5 COMPRÁ POR ACTIVIDAD (Opción B: atajo directo al kit ideal) */}
        <ActivitiesSection config={initialHeroConfig.activities} />

        {/* 2. CARRUSELES DE KITS POR MODELO (C200 / C100+) */}
        <div id="packs-section" className="pb-10">
          {loadingProducts ? (
            <section className="pt-10 sm:pt-14 pb-4 px-4 max-w-6xl mx-auto">
              <div className="h-7 w-40 bg-neutral-200 rounded mb-5 animate-pulse" />
              <div className="flex lg:grid lg:grid-cols-4 gap-4 overflow-hidden animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="flex-shrink-0 w-[235px] sm:w-[260px] lg:w-auto bg-white rounded-2xl overflow-hidden border border-neutral-200"
                  >
                    <div className="aspect-square bg-neutral-200" />
                    <div className="p-4 space-y-2.5">
                      <div className="h-4 bg-neutral-200 rounded w-1/3" />
                      <div className="h-5 bg-neutral-200 rounded w-3/4" />
                      <div className="h-6 bg-neutral-200 rounded w-1/2" />
                      <div className="h-9 bg-neutral-200 rounded-xl mt-2" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            kitGroups.map((group) => (
              <KitCarouselSection
                key={group.slug}
                title={group.title}
                subtitle={group.subtitle}
                viewAllHref={group.viewAllHref}
                items={group.items}
                onAddToCart={handleAddToCart}
              />
            ))
          )}
        </div>

        {/* 3. BANNER COMPACTO "¿SOLO QUERÉS LA CÁMARA?" (Outlet / Cámara sola) */}
        {outletProducts.length > 0 &&
          outletProducts.map((outletProduct) => {
            const outletTiers = resolvePriceTiers({
              price: outletProduct.price,
              cashPrice: outletProduct.cashPrice,
              cardPrice: outletProduct.cardPrice,
              originalPrice: outletProduct.originalPrice,
            });
            const hasDiscount = outletTiers.listPrice !== null;
            const savings = outletTiers.savingsAmount;
            const cleanDesc =
              outletProduct.slug.toLowerCase().includes('c100')
                ? 'Magnética y ultraliviana para empezar a grabar manos libres.'
                : (
                    outletProduct.description ||
                    'La más chica y liviana para empezar a grabar manos libres.'
                  )
                    .replace(/\*/g, '')
                    .slice(0, 90);

            return (
              <section
                key={`outlet-${outletProduct.id}`}
                className="pt-8 pb-6 px-4 max-w-[1260px] mx-auto"
              >
                <div className="bg-[#16181D] rounded-2xl border border-white/10 p-5 sm:px-7 sm:py-6 shadow-lg flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  {/* Izquierda: foto full-bleed sin marcos blancos + texto sin cortes */}
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    {outletProduct.image && (
                      <Link
                        href={`/products/${outletProduct.slug}`}
                        className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-neutral-900 flex-shrink-0 overflow-hidden ring-1 ring-white/10"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={outletProduct.image}
                          alt={outletProduct.alt}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                    )}

                    <div className="min-w-0">
                      <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-red-400 mb-0.5">
                        {outletProduct.badge || 'Cámara sola'}
                      </span>
                      <h2 className="text-lg sm:text-xl font-black text-white tracking-tight leading-snug">
                        ¿Solo querés la cámara?
                      </h2>
                      <p className="text-xs sm:text-sm text-neutral-300 mt-1 leading-snug max-w-xl">
                        <strong className="text-white">{outletProduct.name}</strong> · {cleanDesc}
                      </p>
                    </div>
                  </div>

                  {/* Derecha: contador + precio + ahorro en 1 línea + CTA rojo POV */}
                  <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row sm:items-center md:items-end lg:items-center justify-between gap-3 pt-3.5 border-t border-white/10 md:pt-0 md:border-t-0 flex-shrink-0">
                    <div className="text-left md:text-right lg:text-left">
                      {mounted && hasDiscount && (
                        <p className="text-[11px] font-semibold text-red-400 tabular-nums mb-1">
                          Oferta por{' '}
                          {String(timeLeft.hours).padStart(2, '0')}:
                          {String(timeLeft.minutes).padStart(2, '0')}:
                          {String(timeLeft.seconds).padStart(2, '0')}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 md:justify-end lg:justify-start">
                        <span className="text-2xl font-mono font-black text-white tracking-tight leading-none">
                          $U {outletTiers.mainPrice.toLocaleString('es-UY')}
                        </span>
                        {outletTiers.listPrice !== null && (
                          <span className="text-xs font-mono text-neutral-400 line-through">
                            $U {outletTiers.listPrice.toLocaleString('es-UY')}
                          </span>
                        )}
                        {savings > 0 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30 whitespace-nowrap">
                            Ahorrás $U {savings.toLocaleString('es-UY')}
                          </span>
                        )}
                      </div>
                      {outletTiers.transferPrice !== null && (
                        <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 md:justify-end lg:justify-start">
                          <Landmark className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                          <span>
                            <span className="font-mono">
                              $U {outletTiers.transferPrice.toLocaleString('es-UY')}
                            </span>{' '}
                            por transferencia
                          </span>
                        </p>
                      )}
                    </div>

                    <Link
                      href={`/products/${outletProduct.slug}`}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-extrabold uppercase tracking-wider shadow-md shadow-red-600/25 transition-colors whitespace-nowrap"
                    >
                      <span>Comprar {outletProduct.name}</span>
                      <Icon name="ArrowRightIcon" size={14} />
                    </Link>
                  </div>
                </div>
              </section>
            );
          })}

        {/* 4. COMPLETÁ TU KIT (Accesorios — mismo diseño editorial + auto-carrusel que C200/C100+) */}
        {!loadingProducts && accessoryItems.length > 0 && (
          <div className="pb-6">
            <KitCarouselSection
              title="Completá tu kit"
              subtitle="Accesorios originales, soportes y memorias compatibles"
              viewAllHref="/accessories"
              items={accessoryItems}
              onAddToCart={handleAddToCart}
            />
          </div>
        )}

        {/* 5. SECCIÓN "MIRÁ CÓMO GRABA" (Reels / Videos reales) */}
        <WatchHowItRecordsSection config={initialHeroConfig.showcase} />

        {/* 6. SECCIÓN "LO QUE GRABAN NUESTROS CLIENTES" (Reseñas reales de DB antes del footer) */}
        <HomeReviewsSection summary={initialReviews} />
      </div>
    </div>
  );
};

export default HomepageInteractive;