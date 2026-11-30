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
  Star,
  Truck,
} from 'lucide-react';
import ProductGallery from './ProductGallery';
import ProductStickyNav from './ProductStickyNav';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import { upsertCartItem } from '@/lib/cart';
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
  variant: 'red' | 'green' | 'orange' | 'blue';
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
}

function getBadgeClasses(variant?: PackBadge['variant']) {
  switch (variant) {
    case 'green':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200';
    case 'orange':
      return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200';
    case 'blue':
      return 'bg-sky-50 text-sky-700 ring-1 ring-sky-200';
    case 'red':
    default:
      return 'bg-red-50 text-red-700 ring-1 ring-red-200';
  }
}

export default function ProductDetailsInteractive({
  productInitial,
  galleryInitial,
  addonsDictionary = [],
}: ProductInteractiveProps) {
  const searchParams = useSearchParams();
  const supabase = getSupabaseBrowserClient();
  const product = productInitial;
  const { preset: campaignPreset } = useCampaign();

  const [dbPacks, setDbPacks] = useState<ProductPack[]>([]);
  const [selectedPack, setSelectedPack] = useState<ProductPack | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [componentsLookup, setComponentsLookup] = useState<Map<string, ProductStockLike>>(
    new Map()
  );

  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchPacks() {
      const { data } = await supabase
        .from('products')
        .select('packs')
        .eq('id', product.id)
        .single();

      let loadedPacks: any = data?.packs || [];

      if (typeof loadedPacks === 'string') {
        try {
          loadedPacks = JSON.parse(loadedPacks);
        } catch {}
      }

      if (Array.isArray(loadedPacks) && loadedPacks.length > 0) {
        const normalizedPacks = loadedPacks.map((pack: any) => ({
          ...pack,
          cash_price: pack.cash_price ? Number(pack.cash_price) : null,
          card_price: pack.card_price ? Number(pack.card_price) : null,
          images: Array.isArray(pack.images) ? pack.images : [],
          badge: pack.badge || { text: '', variant: 'red' },
        }));

        setDbPacks(normalizedPacks);

        const urlPackId = searchParams?.get('pack');
        const initialPack = urlPackId
          ? normalizedPacks.find((p: any) => p.id === urlPackId)
          : null;

        setSelectedPack(initialPack || normalizedPacks[0]);
      }
    }

    fetchPacks();
  }, [product.id, supabase, searchParams]);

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
    if (selectedPack && selectedPack.images && selectedPack.images.length > 0) {
      const packImages: GalleryImage[] = selectedPack.images.map((url, i) => ({
        id: `pack-${selectedPack.id}-${i}`,
        url,
        alt: `${product.name} - ${selectedPack.name}`,
        type: 'image' as const,
      }));
      return [...packImages, ...galleryInitial];
    }
    return galleryInitial;
  }, [selectedPack, galleryInitial, product.name]);

  const currentDisplayPrice = selectedPack ? selectedPack.price : Number(product.price);
  const currentOriginalPrice = selectedPack
    ? selectedPack.original_price
    : product.original_price;
  const currentCashPrice = selectedPack ? selectedPack.cash_price : product.cash_price;
  const currentCardPrice = selectedPack ? selectedPack.card_price : product.card_price;

  const hasDualPricing = Boolean(
    currentCashPrice && currentCardPrice && currentCashPrice < currentCardPrice
  );
  const savingsAmount =
    currentOriginalPrice && currentOriginalPrice > currentDisplayPrice
      ? Math.round(currentOriginalPrice - currentDisplayPrice)
      : 0;
  const discountPercent =
    currentOriginalPrice && currentOriginalPrice > currentDisplayPrice
      ? Math.round(((currentOriginalPrice - currentDisplayPrice) / currentOriginalPrice) * 100)
      : 0;

  const currentName = selectedPack ? `${product.name} — ${selectedPack.name}` : product.name;
  // Si el producto tiene packs, no repetimos el tagline largo del pack debajo del H1
  // (ya se muestra la lista limpia en "Qué incluye este kit").
  const currentTagline = dbPacks.length > 0 ? product.resumen || '' : product.resumen || '';
  const currentImage = dynamicGallery[0]?.url || product.image_url;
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

  return (
    <>
      <div ref={topRef} className="max-w-6xl mx-auto px-4 pt-4 sm:pt-6 pb-8 sm:pb-12">
        {/* BREADCRUMB COMPACTO */}
        <div className="mb-4 sm:mb-6 space-y-1">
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

        {/* GRID PRINCIPAL: GALERÍA PRIMERO EN MOBILE, 2 COLUMNAS EN DESKTOP */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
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
          <div className="lg:col-span-6 bg-white rounded-2xl border border-neutral-200/80 shadow-[0_2px_14px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-5">
            {/* Eyebrow + Rating */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-extrabold uppercase tracking-[0.14em] ${campaignPreset.accentTextClass}`}
                >
                  POV Store Uruguay
                </span>

                {currentReviewCount > 0 && (
                  <button
                    type="button"
                    onClick={handleJumpToReviews}
                    className="inline-flex items-center gap-1.5 text-xs text-neutral-600 hover:text-neutral-900 transition-colors"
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
                    <span className="font-bold text-neutral-900">
                      {currentRating.toFixed(1).replace('.', ',')}
                    </span>
                    <span className="text-neutral-400">({currentReviewCount})</span>
                  </button>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-heading font-black text-neutral-900 tracking-tight leading-tight">
                {currentName}
              </h1>

              {currentTagline && (
                <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed">
                  {currentTagline}
                </p>
              )}

              {/* Pill de stock limpio (sin animate-pulse) */}
              <div className="pt-0.5">
                {currentStock > 5 ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    En stock · {currentStock} disponibles
                  </span>
                ) : currentStock > 0 ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-700 ring-1 ring-red-200/80">
                    <Icon name="ExclamationTriangleIcon" size={13} variant="solid" />
                    Últimas {currentStock} {currentStock === 1 ? 'unidad' : 'unidades'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-neutral-100 text-neutral-600 ring-1 ring-neutral-200">
                    Sin stock por el momento
                  </span>
                )}
              </div>
            </div>

            {/* CAJA DE PRECIO ÚNICA Y CLARA */}
            <div className="rounded-2xl bg-neutral-50/90 border border-neutral-200/80 p-4 space-y-2">
              <div className="flex flex-wrap items-baseline gap-2.5">
                {currentOriginalPrice && currentOriginalPrice > currentDisplayPrice && (
                  <span className="text-sm font-mono text-neutral-400 line-through">
                    $U {currentOriginalPrice.toLocaleString('es-UY')}
                  </span>
                )}

                <span className="text-3xl sm:text-[34px] font-mono font-black text-neutral-900 tracking-tight leading-none">
                  $U {currentDisplayPrice.toLocaleString('es-UY')}
                </span>

                {savingsAmount > 0 && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/90">
                    Ahorrás $U {savingsAmount.toLocaleString('es-UY')}
                  </span>
                )}
              </div>

              {hasDualPricing ? (
                <div className="text-xs text-neutral-600 space-y-0.5 pt-0.5">
                  <p className="font-semibold text-emerald-700">
                    Transferencia bancaria: $U {currentCashPrice!.toLocaleString('es-UY')}{' '}
                    <span className="text-emerald-600/90 font-normal">
                      (ahorrás $U {(currentCardPrice! - currentCashPrice!).toLocaleString('es-UY')})
                    </span>
                  </p>
                  <p className="text-neutral-500">
                    Hasta 12 cuotas sin interés con Mercado Pago ($U{' '}
                    {currentCardPrice!.toLocaleString('es-UY')})
                  </p>
                </div>
              ) : (
                <p className="text-xs text-neutral-500">
                  Hasta <strong className="text-neutral-700">12 cuotas sin interés</strong> con
                  Mercado Pago · <strong className="text-emerald-700">5% OFF</strong> por
                  transferencia en tu primera compra
                </p>
              )}
            </div>

            {/* SELECTOR DE KITS (solo si el producto tiene packs) */}
            {dbPacks.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className={`w-1 h-4 rounded-full ${campaignPreset.accentBgClass}`} />
                  <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-neutral-900">
                    Elegí tu kit
                  </h2>
                </div>

                <div className="space-y-2.5">
                  {dbPacks.map((pack) => {
                    const isSelected = selectedPack?.id === pack.id;
                    const packSavings =
                      pack.original_price && pack.original_price > pack.price
                        ? Math.round(pack.original_price - pack.price)
                        : 0;

                    return (
                      <div
                        key={pack.id}
                        className={`rounded-2xl border transition-all duration-200 ${
                          isSelected
                            ? `bg-white shadow-sm ${campaignPreset.accentSelectedCardClass}`
                            : 'border-neutral-200 bg-neutral-50/60 hover:border-neutral-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handlePackSelect(pack)}
                          className="w-full p-3.5 sm:p-4 text-left"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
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
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm sm:text-[15px] font-extrabold text-neutral-900 leading-snug">
                                    {pack.name}
                                  </span>
                                  {pack.badge?.text && (
                                    <span
                                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wide ${getBadgeClasses(
                                        pack.badge.variant
                                      )}`}
                                    >
                                      {pack.badge.text}
                                    </span>
                                  )}
                                </div>
                                {!isSelected && pack.tagline && (
                                  <p className="text-[11px] text-neutral-500 mt-1 leading-snug">
                                    {pack.tagline}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="text-right flex-shrink-0">
                              {pack.original_price && pack.original_price > pack.price && (
                                <p className="text-[11px] font-mono text-neutral-400 line-through leading-none mb-0.5">
                                  $U {pack.original_price.toLocaleString('es-UY')}
                                </p>
                              )}
                              <p className="text-base sm:text-lg font-mono font-black text-neutral-900 leading-none">
                                $U {pack.price.toLocaleString('es-UY')}
                              </p>
                              {packSavings > 0 && (
                                <span className="inline-block mt-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                                  Ahorrás $U {packSavings.toLocaleString('es-UY')}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>

                        {isSelected && pack.includes && pack.includes.length > 0 && (
                          <div className="px-4 pb-3.5 pt-2.5 border-t border-neutral-100">
                            <p className="text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-2">
                              Qué incluye este kit
                            </p>
                            <ul className="space-y-1.5">
                              {pack.includes.map((itemId, idx) => {
                                const itemData = addonsDictionary.find((a) => a.id === itemId);
                                const rawLabel = itemData ? itemData.name : itemId;
                                // Evita doble tilde ("✓ ✅ ...") cuando el texto cargado en DB ya trae check
                                const label = String(rawLabel).replace(/^\s*[✅✔✓]\s*/u, '');
                                return (
                                  <li
                                    key={`${itemId}-${idx}`}
                                    className="flex items-start gap-2 text-xs text-neutral-700"
                                  >
                                    <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                                    <span className="font-medium leading-snug">{label}</span>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEPPER + CTA PRINCIPAL EN LÍNEA (estilo Home / TuRación) */}
            <div className="flex items-center gap-2.5 pt-1">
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

            {/* 4 MICRO-BENEFICIOS LIMPIOS (estilo TuRación adaptado a POV) */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-100 text-xs text-neutral-700">
                <Truck className={`w-4 h-4 flex-shrink-0 ${campaignPreset.accentTextClass}`} />
                <span>
                  <strong className="text-neutral-900">Envío gratis</strong> desde $U 2.000 a todo
                  Uruguay · Despacho en 24 h
                </span>
              </div>
              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-100 text-xs text-neutral-700">
                <CreditCard className={`w-4 h-4 flex-shrink-0 ${campaignPreset.accentTextClass}`} />
                <span>
                  <strong className="text-neutral-900">Pago seguro</strong> · Mercado Pago hasta 12
                  cuotas o transferencia
                </span>
              </div>
              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-100 text-xs text-neutral-700">
                <ShieldCheck className={`w-4 h-4 flex-shrink-0 ${campaignPreset.accentTextClass}`} />
                <span>
                  <strong className="text-neutral-900">Garantía oficial</strong> y cambios sin
                  vueltas
                </span>
              </div>
              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-100 text-xs text-neutral-700">
                <MessageCircle className={`w-4 h-4 flex-shrink-0 ${campaignPreset.accentTextClass}`} />
                <span>
                  <strong className="text-neutral-900">Soporte por WhatsApp 24/7</strong> antes y
                  después de tu compra
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
