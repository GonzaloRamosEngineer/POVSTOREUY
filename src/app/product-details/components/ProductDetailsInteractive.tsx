'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import ProductGallery from './ProductGallery';
import ProductStickyNav from './ProductStickyNav';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import { upsertCartItem } from '@/lib/cart';
import { resolvePriceTiers } from '@/lib/pricing/priceTiers';
import { resolveBadgePresentation } from '@/lib/pricing/badgeStyle';
import PriceBreakdown from '@/components/pricing/PriceBreakdown';
import Icon from '@/components/ui/AppIcon';
import { useCampaign } from '@/components/campaign/CampaignProvider';
import {
  buildProductsLookup,
  computePackEffectiveStock,
  type ProductStockLike,
} from '@/lib/packs/computePackStock';

interface GalleryImage {
  id: string;
  url: string;
  alt: string;
  type: 'image' | 'video';
}

type PackBadge = {
  text: string;
  variant: string;
};

interface ProductPackComponent {
  product_id: string;
  quantity: number;
  role?: 'primary' | 'component';
}

interface ProductPack {
  id: string;
  name: string;
  tagline: string;
  price: number;
  original_price: number | null;
  cash_price?: number | null;
  card_price?: number | null;
  includes: string[];
  images?: string[];
  video_url?: string | null;
  video_first?: boolean;
  video_position?: number | null;
  components?: ProductPackComponent[];
  badge?: PackBadge;
}

interface ProductData {
  id: string;
  name: string;
  model: string;
  description: string;
  resumen?: string;
  price: number;
  original_price: number | null;
  cash_price?: number | null;
  card_price?: number | null;
  image_url: string;
  video_url?: string | null;
  stock_count: number;
  features: string[] | string;
  is_active: boolean;
  is_accessory?: boolean;
  packs?: ProductPack[];
  rating?: number;
  review_count?: number;
  shipping_info?: string;
  warranty_info?: string;
  payment_info?: string;
}

interface ProductInteractiveProps {
  productInitial: ProductData;
  galleryInitial: GalleryImage[];
  addonsDictionary?: any[];
  initialPackId?: string | null;
}

function parseInitialPacks(rawPacks: unknown): ProductPack[] {
  let loaded: unknown = rawPacks || [];
  if (typeof loaded === 'string') {
    try {
      loaded = JSON.parse(loaded);
    } catch {
      loaded = [];
    }
  }
  if (!Array.isArray(loaded) || loaded.length === 0) return [];
  return loaded.map((pack: any) => ({
    ...pack,
    cash_price: pack.cash_price ? Number(pack.cash_price) : null,
    card_price: pack.card_price ? Number(pack.card_price) : null,
    images: Array.isArray(pack.images) ? pack.images : [],
    badge: pack.badge || { text: '', variant: 'red' },
  }));
}

export default function ProductDetailsInteractive({
  productInitial,
  galleryInitial,
  addonsDictionary = [],
  initialPackId = null,
}: ProductInteractiveProps) {
  const searchParams = useSearchParams();
  const supabase = getSupabaseBrowserClient();
  const product = productInitial;
  const { campaign, preset: campaignPreset } = useCampaign();

  const initialPacks = useMemo(
    () => parseInitialPacks((productInitial as any)?.packs),
    [productInitial]
  );

  const [dbPacks, setDbPacks] = useState<ProductPack[]>(initialPacks);
  const [selectedPack, setSelectedPack] = useState<ProductPack | null>(() => {
    if (initialPacks.length === 0) return null;
    const targetId = initialPackId || searchParams?.get('pack') || null;
    const matched = targetId ? initialPacks.find((p) => p.id === targetId) : null;
    return matched || initialPacks[0];
  });
  const [isAdding, setIsAdding] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [componentsLookup, setComponentsLookup] = useState<Map<string, ProductStockLike>>(
    new Map()
  );

  const topRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const [ctaOutOfView, setCtaOutOfView] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observers: IntersectionObserver[] = [];

    const ctaEl = ctaRef.current;
    if (ctaEl) {
      const ctaObs = new IntersectionObserver(
        ([entry]) => setCtaOutOfView(!entry.isIntersecting),
        { threshold: 0.1 }
      );
      ctaObs.observe(ctaEl);
      observers.push(ctaObs);
    }

    const footerEl = document.querySelector('footer');
    if (footerEl) {
      const footerObs = new IntersectionObserver(
        ([entry]) => setFooterVisible(entry.isIntersecting),
        { threshold: 0.05 }
      );
      footerObs.observe(footerEl);
      observers.push(footerObs);
    }

    return () => observers.forEach((obs) => obs.disconnect());
  }, []);

  const showStickyBar = ctaOutOfView && !footerVisible;

  // Sincroniza el pack seleccionado si cambia el query param ?pack= en el cliente
  useEffect(() => {
    if (dbPacks.length === 0) return;
    const urlPackId = searchParams?.get('pack') || initialPackId;
    if (!urlPackId) return;
    const matched = dbPacks.find((p) => p.id === urlPackId);
    if (matched && matched.id !== selectedPack?.id) {
      setSelectedPack(matched);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, initialPackId, dbPacks]);

  // Fallback solo si productInitial no trajo packs (e.g. uso legacy del componente)
  useEffect(() => {
    if (initialPacks.length > 0) return;
    let active = true;
    async function fetchPacks() {
      const { data } = await supabase
        .from('products')
        .select('packs')
        .eq('id', product.id)
        .single();

      if (!active) return;
      const normalizedPacks = parseInitialPacks(data?.packs);
      if (normalizedPacks.length > 0) {
        setDbPacks(normalizedPacks);
        const urlPackId = searchParams?.get('pack') || initialPackId;
        const matched = urlPackId ? normalizedPacks.find((p) => p.id === urlPackId) : null;
        setSelectedPack(matched || normalizedPacks[0]);
      }
    }

    fetchPacks();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id, supabase, initialPacks.length]);

  // Carga lookup de componentes para calcular stock derivado de packs
  useEffect(() => {
    if (dbPacks.length === 0) return;
    const componentIds = new Set<string>();
    for (const pack of dbPacks) {
      for (const c of pack.components || []) {
        if (c?.product_id) componentIds.add(c.product_id);
      }
    }
    if (componentIds.size === 0) return;

    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from('products')
        .select('id, name, stock_count, is_active')
        .in('id', Array.from(componentIds));
      if (cancelled || !data) return;
      const rows: ProductStockLike[] = data.map((p: any) => ({
        id: p.id,
        name: p.name,
        stock_count: Number(p.stock_count ?? 0),
        is_active: p.is_active !== false,
      }));
      rows.push({
        id: product.id,
        name: product.name,
        stock_count: Number(product.stock_count ?? 0),
        is_active: product.is_active !== false,
      });
      setComponentsLookup(buildProductsLookup(rows));
    })();
    return () => {
      cancelled = true;
    };
  }, [dbPacks, supabase, product.id, product.name, product.stock_count, product.is_active]);

  useEffect(() => {
    const urlPackId = searchParams?.get('pack');

    if (dbPacks.length > 0) {
      if (urlPackId) {
        const foundPack = dbPacks.find((p) => p.id === urlPackId);
        if (foundPack) {
          setSelectedPack(foundPack);
        }
      } else {
        setSelectedPack(dbPacks[0]);
      }
    }
  }, [searchParams, dbPacks]);

  useEffect(() => {
    setQuantity(1);
  }, [selectedPack?.id]);

  const currentStock = useMemo(() => {
    if (!selectedPack) return Math.max(0, Number(product.stock_count ?? 0));
    if (componentsLookup.size === 0) return 0;
    return computePackEffectiveStock(selectedPack, componentsLookup).stock;
  }, [selectedPack, product.stock_count, componentsLookup]);

  const dynamicGallery = useMemo(() => {
    const productVideoSlide: GalleryImage[] =
      product.video_url && product.video_url.trim()
        ? [
            {
              id: `product-video-${product.id}`,
              url: product.video_url.trim(),
              alt: `Video de ${product.name}`,
              type: 'video',
            },
          ]
        : [];

    if (selectedPack) {
      const packImages: GalleryImage[] = (selectedPack.images || []).map((url, i) => ({
        id: `pack-${selectedPack.id}-${i}`,
        url,
        alt: `${product.name} - ${selectedPack.name}`,
        type: 'image' as const,
      }));
      const packVideoSlide: GalleryImage[] =
        selectedPack.video_url && selectedPack.video_url.trim()
          ? [
              {
                id: `pack-video-${selectedPack.id}`,
                url: selectedPack.video_url.trim(),
                alt: `Video de ${selectedPack.name}`,
                type: 'video',
              },
            ]
          : [];

      // Insertamos el video del kit en la posición exacta elegida con drag & drop (video_position)
      if (packImages.length > 0 || packVideoSlide.length > 0) {
        const mergedPackSlides = [...packImages];
        if (packVideoSlide.length > 0) {
          const rawPos =
            selectedPack.video_position != null && Number.isFinite(Number(selectedPack.video_position))
              ? Math.trunc(Number(selectedPack.video_position))
              : selectedPack.video_first
                ? 0
                : Math.min(1, mergedPackSlides.length);
          const clampedPos = Math.max(0, Math.min(mergedPackSlides.length, rawPos));
          mergedPackSlides.splice(clampedPos, 0, packVideoSlide[0]);
        }
        return [
          ...mergedPackSlides,
          ...galleryInitial,
          ...(packVideoSlide.length === 0 ? productVideoSlide : []),
        ];
      }
    }

    if (productVideoSlide.length > 0 && galleryInitial.length > 0) {
      const [firstImg, ...restImgs] = galleryInitial;
      return [firstImg, ...productVideoSlide, ...restImgs];
    }
    return [...galleryInitial, ...productVideoSlide];
  }, [selectedPack, galleryInitial, product.id, product.name, product.video_url]);

  const currentDisplayPrice = selectedPack ? selectedPack.price : Number(product.price);
  const currentOriginalPrice = selectedPack
    ? selectedPack.original_price
    : product.original_price;
  const currentCashPrice = selectedPack ? selectedPack.cash_price : product.cash_price;
  const currentCardPrice = selectedPack ? selectedPack.card_price : product.card_price;

  // Sólo para MOSTRAR: número grande = Mercado Pago, transferencia como línea
  // secundaria. `currentDisplayPrice` sigue siendo lo que viaja al carrito.
  const currentTiers = resolvePriceTiers({
    price: currentDisplayPrice,
    cashPrice: currentCashPrice,
    cardPrice: currentCardPrice,
    originalPrice: currentOriginalPrice,
  });
  const discountPercent = currentTiers.discountPercent;

  const currentName = selectedPack ? `${product.name} — ${selectedPack.name}` : product.name;
  // Si el producto tiene packs, no repetimos el tagline largo del pack debajo del H1
  // (ya se muestra la lista limpia en "Qué incluye este kit").
  const currentTagline = dbPacks.length > 0 ? product.resumen || '' : product.resumen || '';
  const currentImage =
    dynamicGallery.find((g) => g.type === 'image')?.url || product.image_url;
  const currentRating = product.rating || 5;
  const currentReviewCount = product.review_count || 0;

  const handlePackSelect = (pack: ProductPack) => {
    setSelectedPack(pack);
  };

  const handleJumpToReviews = () => {
    window.dispatchEvent(new CustomEvent('pdp-select-tab', { detail: 'reviews' }));
    const el = document.getElementById('pdp-tabs');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleAddToCart = () => {
    if (currentStock <= 0) return;

    setIsAdding(true);

    let cartProductName = product.name;
    if (selectedPack) {
      cartProductName = `${product.name} - ${selectedPack.name}`;
    }

    const isPack = Boolean(selectedPack);
    const cartItemId = isPack ? `pack::${product.id}::${selectedPack!.id}` : product.id;

    upsertCartItem({
      id: cartItemId,
      name: cartProductName,
      model: product.model,
      price: currentDisplayPrice,
      cash_price: currentCashPrice,
      card_price: currentCardPrice,
      quantity,
      image: currentImage,
      alt: cartProductName,
      stock: currentStock,
      ...(isPack
        ? {
            type: 'pack',
            parent_product_id: product.id,
            pack_id: selectedPack!.id,
            price_preview: currentDisplayPrice,
          }
        : {
            type: 'product',
            product_id: product.id,
          }),
    } as any);

    window.dispatchEvent(new Event('cart-updated'));
    window.dispatchEvent(new Event('open-cart-drawer'));

    setTimeout(() => {
      setIsAdding(false);
    }, 350);
  };

  if (product.is_active === false) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-neutral-500 font-medium">
        Este producto no está disponible actualmente.
      </div>
    );
  }

  const backHref = product.is_accessory ? '/accessories' : '/';
  const backLabel = product.is_accessory ? 'Volver a accesorios' : 'Volver a la tienda';
  const categoryLabel = product.is_accessory ? 'Accesorios' : 'Cámaras y Kits';

  const scrollToKitSelector = () => {
    const el = document.getElementById('kit-selector');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const renderHeaderBlock = () => (
    <div className="space-y-1.5">
      {currentReviewCount > 0 && (
        <button
          type="button"
          onClick={handleJumpToReviews}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-neutral-600 hover:text-neutral-900 transition-colors"
        >
          <span className="inline-flex items-center gap-0.5 text-amber-400">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-3.5 h-3.5 ${
                  star <= Math.round(currentRating)
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-neutral-300'
                }`}
              />
            ))}
          </span>
          <span className="font-extrabold text-neutral-900">
            {currentRating.toFixed(1).replace('.', ',')}
          </span>
          <span className="text-neutral-400">·</span>
          <span className="underline underline-offset-2 text-neutral-500 hover:text-neutral-900">
            {currentReviewCount}{' '}
            {currentReviewCount === 1 ? 'opinión' : 'opiniones'}
          </span>
        </button>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl sm:text-3xl font-heading font-black text-neutral-900 tracking-tight leading-tight">
          {selectedPack ? selectedPack.name : currentName}
        </h1>

        {currentStock <= 0 ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-neutral-100 text-neutral-600 ring-1 ring-neutral-200">
            Sin stock
          </span>
        ) : campaign.showLowStockBadge !== false &&
          currentStock <=
            (typeof campaign.lowStockThreshold === 'number' && campaign.lowStockThreshold >= 1
              ? campaign.lowStockThreshold
              : 5) ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 ring-1 ring-red-200/80">
            <Icon name="ExclamationTriangleIcon" size={12} variant="solid" />
            {currentStock === 1
              ? '¡Solo queda 1 disponible!'
              : `¡Solo quedan ${currentStock} disponibles!`}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80">
            <CheckCircle2 className="w-3 h-3" />
            En stock
          </span>
        )}
      </div>

      {currentTagline && (
        <p className="text-xs sm:text-sm text-neutral-500 leading-snug">
          {currentTagline}
        </p>
      )}
    </div>
  );

  return (
    <>
      <div ref={topRef} className="max-w-6xl mx-auto px-4 pt-4 sm:pt-6 pb-8 sm:pb-12">
        {/* BREADCRUMB COMPACTO */}
        <div className="mb-3 sm:mb-5 space-y-1">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </Link>
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[11px] text-neutral-400 truncate"
          >
            <Link href="/" className="hover:text-neutral-700 transition-colors">
              Inicio
            </Link>
            <span>/</span>
            <Link href={backHref} className="hover:text-neutral-700 transition-colors">
              {categoryLabel}
            </Link>
            <span>/</span>
            <span className="text-neutral-600 font-medium truncate">{product.name}</span>
          </nav>
        </div>

        {/* ENCABEZADO COMPACTO ARRIBA DE LA FOTO SOLO EN MOBILE (2 líneas, sin empujar la foto) */}
        <div className="lg:hidden mb-3.5">{renderHeaderBlock()}</div>

        {/* GRID PRINCIPAL: GALERÍA IZQUIERDA + BUY BOX DERECHA */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-start">
          {/* COLUMNA IZQUIERDA: GALERÍA 1:1 LIMPIA */}
          <div className="lg:col-span-6 w-full lg:sticky lg:top-28">
            <ProductGallery
              key={selectedPack?.id || 'main'}
              images={dynamicGallery}
              productName={product.name}
              discountPercent={discountPercent}
            />
          </div>

          {/* COLUMNA DERECHA: BUY BOX COMPACTA Y CLARA */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-neutral-200/80 shadow-[0_2px_14px_rgba(0,0,0,0.04)] p-4 sm:p-6 space-y-5">
            {/* Encabezado desktop */}
            <div className="hidden lg:block">{renderHeaderBlock()}</div>

            {/* CAJA DE PRECIO ÚNICA Y CLARA (visible de una arriba del selector de kits) */}
            <div className="rounded-2xl bg-neutral-50/90 border border-neutral-200/80 p-4 sm:p-5 space-y-3">
              <PriceBreakdown
                tiers={currentTiers}
                variant="detail"
                showInstallments={true}
              />

              {/* Promesa del 5% de primera compra cuando el producto no tiene precio diferencial por transferencia */}
              {currentTiers.transferPrice === null && (
                <p className="pt-3 border-t border-neutral-200/80 text-xs sm:text-[13px] font-semibold text-emerald-700">
                  5% OFF por transferencia en tu primera compra
                </p>
              )}
            </div>

            {/* SELECTOR DE KITS EN GRILLA 2×2 (solo si el producto tiene packs) */}
            {dbPacks.length > 0 && (
              <div id="kit-selector" className="space-y-4 scroll-mt-28">
                <div className="flex items-center gap-2">
                  <span className={`w-1 h-4 rounded-full ${campaignPreset.accentBgClass}`} />
                  <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-neutral-900">
                    Elegí tu kit
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {dbPacks.map((pack) => {
                    const isSelected = selectedPack?.id === pack.id;
                    const packTiers = resolvePriceTiers({
                      price: pack.price,
                      cashPrice: pack.cash_price,
                      cardPrice: pack.card_price,
                      originalPrice: pack.original_price,
                    });
                    const shortKitName = pack.name.replace(/^Kit\s+/i, '');

                    return (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => handlePackSelect(pack)}
                        className={`rounded-2xl border p-3 sm:p-3.5 text-left transition-all duration-200 flex flex-col justify-between gap-2.5 ${
                          isSelected
                            ? `bg-white shadow-sm ${campaignPreset.accentSelectedCardClass}`
                            : 'border-neutral-200 bg-neutral-50/50 hover:border-neutral-300 hover:bg-white'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-1.5">
                            <span className="text-xs sm:text-sm font-extrabold text-neutral-900 leading-tight">
                              {shortKitName}
                            </span>
                            <span
                              className="mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                              style={{
                                borderColor: isSelected ? campaignPreset.accentHex : '#D4D4D4',
                              }}
                            >
                              {isSelected && (
                                <span
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: campaignPreset.accentHex }}
                                />
                              )}
                            </span>
                          </div>

                          {pack.badge?.text && (() => {
                            const pres = resolveBadgePresentation(pack.badge.variant, pack.badge.text);
                            return (
                              <span
                                className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wide ${pres.className}`}
                                style={pres.style}
                              >
                                {pack.badge.text}
                              </span>
                            );
                          })()}
                        </div>

                        <div className="pt-1 space-y-0.5">
                          <p className="text-sm sm:text-base font-mono font-black text-neutral-900 leading-none">
                            $U {packTiers.mainPrice.toLocaleString('es-UY')}{' '}
                            <span className="text-[10px] font-sans font-medium text-neutral-400">
                              tarjeta
                            </span>
                          </p>
                          {packTiers.transferPrice !== null && (
                            <p className="text-[11px] font-semibold text-emerald-700 leading-tight">
                              <span className="font-mono">
                                $U {packTiers.transferPrice.toLocaleString('es-UY')}
                              </span>{' '}
                              transf.
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* BLOQUE "TU KIT X INCLUYE" EN 2 COLUMNAS (fuera de las cards para que no salten) */}
                {selectedPack && selectedPack.includes && selectedPack.includes.length > 0 && (
                  <div className="pt-3 border-t border-neutral-100">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <h3 className="text-xs sm:text-sm font-extrabold text-neutral-900">
                        Tu {selectedPack.name} incluye
                      </h3>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <Check className="w-3 h-3" />
                        Todo incluido
                      </span>
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                      {selectedPack.includes.map((itemId, idx) => {
                        const itemData = addonsDictionary.find((a) => a.id === itemId);
                        const rawLabel = String(itemData ? itemData.name : itemId);
                        const isGift = /regalo/i.test(rawLabel);
                        const cleanedLabel = rawLabel
                          .replace(/^\s*[✅✔✓]\s*/u, '')
                          .replace(/\s*\(¡?de regalo!?[^)]*\)/gi, '')
                          .trim();

                        return (
                          <li
                            key={`${itemId}-${idx}`}
                            className="flex items-start gap-2 text-xs text-neutral-700"
                          >
                            <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                            <span className="font-medium leading-snug">
                              {cleanedLabel}
                              {isGift && (
                                <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 align-middle">
                                  De regalo
                                </span>
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* STEPPER + CTA PRINCIPAL EN LÍNEA */}
            <div ref={ctaRef} className="flex items-center gap-2.5 pt-1">
              {currentStock > 0 && (
                <div className="inline-flex items-center rounded-full border border-neutral-200 bg-neutral-50 h-12 px-1 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Restar cantidad"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-600 hover:bg-neutral-200/70 disabled:opacity-30 transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-black text-neutral-900 tabular-nums select-none">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(currentStock, q + 1))}
                    disabled={quantity >= currentStock}
                    aria-label="Sumar cantidad"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-600 hover:bg-neutral-200/70 disabled:opacity-30 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={currentStock <= 0 || isAdding}
                className={`flex-1 h-12 rounded-full font-extrabold uppercase tracking-wider text-xs sm:text-sm transition-all flex items-center justify-center gap-2 ${
                  currentStock <= 0
                    ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                    : `active:scale-[0.98] shadow-md ${campaignPreset.ctaClass}`
                }`}
              >
                {currentStock <= 0
                  ? 'Agotado'
                  : isAdding
                  ? 'Agregado ✓'
                  : 'Agregar al carrito'}
              </button>
            </div>

            {/* 4 MICRO-BENEFICIOS DE CONVERSIÓN */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-100 text-xs text-neutral-700">
                <Truck className={`w-4 h-4 flex-shrink-0 ${campaignPreset.accentTextClass}`} />
                <span>
                  <strong className="text-neutral-900">Envío gratis</strong> · Recibila en tu casa
                  sin pagar de más
                </span>
              </div>
              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-100 text-xs text-neutral-700">
                <CreditCard className={`w-4 h-4 flex-shrink-0 ${campaignPreset.accentTextClass}`} />
                <span>
                  <strong className="text-neutral-900">Compra segura</strong> · Pagá con la
                  tranquilidad de Mercado Pago
                </span>
              </div>
              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-100 text-xs text-neutral-700">
                <ShieldCheck className={`w-4 h-4 flex-shrink-0 ${campaignPreset.accentTextClass}`} />
                <span>
                  <strong className="text-neutral-900">Garantía oficial</strong> · Respaldo directo
                  en Uruguay y cambios sin vueltas
                </span>
              </div>
              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-100 text-xs text-neutral-700">
                <MessageCircle className={`w-4 h-4 flex-shrink-0 ${campaignPreset.accentTextClass}`} />
                <span>
                  <strong className="text-neutral-900">Asesoramiento personalizado</strong> · Te
                  ayudamos antes y después de tu compra
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BARRA INFERIOR FIJA INTELIGENTE (aparece cuando el CTA principal sale de pantalla) */}
      {showStickyBar && currentStock > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-[85] bg-white/95 backdrop-blur-md border-t border-neutral-200 shadow-[0_-6px_24px_rgba(0,0,0,0.08)]">
          {/* Mobile: 2 filas prolijas para que el nombre del kit nunca se corte */}
          <div className="sm:hidden px-4 py-2.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-extrabold text-neutral-900 leading-tight line-clamp-2">
                {selectedPack ? selectedPack.name : product.name}
              </p>
              {dbPacks.length > 1 && (
                <button
                  type="button"
                  onClick={scrollToKitSelector}
                  className="text-[11px] font-semibold text-neutral-500 hover:text-neutral-900 underline underline-offset-2 flex-shrink-0"
                >
                  Cambiar kit
                </button>
              )}
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-base font-mono font-black text-neutral-900 leading-none">
                  $U {currentTiers.mainPrice.toLocaleString('es-UY')}
                </p>
                {currentTiers.transferPrice !== null && (
                  <p className="text-[11px] font-semibold text-emerald-700 leading-tight mt-0.5">
                    $U {currentTiers.transferPrice.toLocaleString('es-UY')} por transf.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isAdding}
                className={`inline-flex items-center justify-center gap-1.5 px-5 h-10 rounded-xl font-extrabold uppercase tracking-wider text-xs shadow-md active:scale-[0.98] transition-all whitespace-nowrap ${campaignPreset.ctaClass}`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>
                  {isAdding
                    ? 'Agregado ✓'
                    : selectedPack
                    ? 'Comprar mi kit'
                    : 'Agregar'}
                </span>
              </button>
            </div>
          </div>

          {/* Desktop / Tablet: 1 fila limpia con miniatura */}
          <div className="hidden sm:flex max-w-6xl mx-auto px-4 py-3 items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {currentImage && (
                <div className="w-11 h-11 rounded-lg bg-neutral-100 border border-neutral-200 overflow-hidden flex-shrink-0 p-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={currentImage}
                    alt={currentName}
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-extrabold text-neutral-900 truncate">
                    {selectedPack ? selectedPack.name : product.name}
                  </p>
                  {dbPacks.length > 1 && (
                    <button
                      type="button"
                      onClick={scrollToKitSelector}
                      className="text-[11px] font-semibold text-neutral-500 hover:text-neutral-900 underline underline-offset-2 flex-shrink-0"
                    >
                      Cambiar kit
                    </button>
                  )}
                </div>
                <div className="flex items-baseline gap-2.5 mt-0.5">
                  <span className="text-base font-mono font-black text-neutral-900 leading-none">
                    $U {currentTiers.mainPrice.toLocaleString('es-UY')}
                  </span>
                  {currentTiers.transferPrice !== null && (
                    <span className="text-xs font-semibold text-emerald-700 leading-none">
                      $U {currentTiers.transferPrice.toLocaleString('es-UY')} por transferencia
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isAdding}
              className={`inline-flex items-center justify-center gap-2 px-6 h-11 rounded-xl font-extrabold uppercase tracking-wider text-xs shadow-md active:scale-[0.98] transition-all whitespace-nowrap flex-shrink-0 ${campaignPreset.ctaClass}`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>
                {isAdding
                  ? 'Agregado ✓'
                  : selectedPack
                  ? 'Comprar mi kit'
                  : 'Agregar al carrito'}
              </span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
