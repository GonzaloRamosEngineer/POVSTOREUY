'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarClock, Sparkles } from 'lucide-react';
import ProductCard, { ProductCardProps } from '@/app/homepage/components/ProductCard';
import { CampaignDiscountSeal } from '@/components/campaign/CampaignProvider';
import {
  HomeCampaignConfig,
  getActiveCampaignPreset,
  isCampaignActive,
} from '@/lib/hero/heroConfig';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import { buildProductsLookup, computePackEffectiveStock } from '@/lib/packs/computePackStock';
import { readCart, upsertCartItem, incrementItem } from '@/lib/cart';
import { resolvePriceTiers } from '@/lib/pricing/priceTiers';

interface OfferItem extends ProductCardProps {
  discountPercent: number;
  category: 'kits' | 'accessories';
}

interface OfertasInteractiveProps {
  campaign: HomeCampaignConfig;
}

const DISCOUNT_TIERS = [10, 15, 20, 25, 30];

export default function OfertasInteractive({ campaign }: OfertasInteractiveProps) {
  const active = isCampaignActive(campaign);
  const preset = getActiveCampaignPreset(campaign);

  const [items, setItems] = useState<OfferItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'kits' | 'accessories'>('all');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase
          .from('products')
          .select(
            'id, slug, name, model, price, original_price, cash_price, card_price, image_url, stock_count, is_active, is_accessory, packs'
          )
          .eq('is_active', true);

        if (error || !data || !mounted) {
          setLoading(false);
          return;
        }

        const lookup = buildProductsLookup(
          data.map((p: any) => ({
            id: p.id,
            name: p.name,
            stock_count: Number(p.stock_count ?? 0),
            is_active: p.is_active !== false,
          }))
        );

        const offers: OfferItem[] = [];

        data.forEach((p: any) => {
          const slug = p.slug && p.slug.trim() ? p.slug : p.id;
          const price = Number(p.price);
          const orig = p.original_price != null ? Number(p.original_price) : 0;
          const cash = p.cash_price != null ? Number(p.cash_price) : null;
          const card = p.card_price != null ? Number(p.card_price) : null;
          // El % se calcula contra el precio principal (Mercado Pago), igual que la card.
          const tiers = resolvePriceTiers({
            price,
            cashPrice: cash,
            cardPrice: card,
            originalPrice: orig,
          });

          if (tiers.listPrice !== null && p.is_accessory) {
            const pct = tiers.discountPercent;
            offers.push({
              id: p.id,
              slug,
              name: p.name,
              price,
              originalPrice: orig,
              cashPrice: cash,
              cardPrice: card,
              image: p.image_url,
              alt: p.name,
              features: [],
              stockCount: Math.max(0, Number(p.stock_count ?? 0)),
              discountPercent: pct,
              category: 'accessories',
            });
          }

          let packs: any[] = [];
          if (typeof p.packs === 'string') {
            try {
              packs = JSON.parse(p.packs);
            } catch {}
          } else if (Array.isArray(p.packs)) {
            packs = p.packs;
          }

          packs.forEach((pack) => {
            const pPrice = Number(pack.price);
            const pOrig = pack.original_price != null ? Number(pack.original_price) : 0;
            const pCash = pack.cash_price != null ? Number(pack.cash_price) : null;
            const pCard = pack.card_price != null ? Number(pack.card_price) : null;
            const packTiers = resolvePriceTiers({
              price: pPrice,
              cashPrice: pCash,
              cardPrice: pCard,
              originalPrice: pOrig,
            });
            if (packTiers.listPrice !== null) {
              const pct = packTiers.discountPercent;
              const eff = computePackEffectiveStock(pack, lookup);
              offers.push({
                id: `${p.id}-${pack.id}`,
                slug: `${slug}?pack=${pack.id}`,
                name: `${p.name} — ${pack.name}`,
                price: pPrice,
                originalPrice: pOrig,
                cashPrice: pCash,
                cardPrice: pCard,
                image: pack.images?.[0] || p.image_url,
                alt: `${p.name} ${pack.name}`,
                features: [],
                stockCount: eff.stock,
                discountPercent: pct,
                category: 'kits',
              });
            }
          });
        });

        offers.sort((a, b) => b.discountPercent - a.discountPercent);
        setItems(offers);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const availableTiers = useMemo(() => {
    return DISCOUNT_TIERS.filter((t) => items.some((it) => it.discountPercent >= t));
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (minDiscount > 0 && it.discountPercent < minDiscount) return false;
      if (categoryFilter !== 'all' && it.category !== categoryFilter) return false;
      return true;
    });
  }, [items, minDiscount, categoryFilter]);

  const handleAddToCart = (productId: string, quantity = 1) => {
    const prod = items.find((p) => p.id === productId);
    if (!prod || prod.stockCount <= 0) return;

    const currentCart = readCart();
    const existing = currentCart.find((item) => item.id === prod.id);
    const qtyToAdd = Math.max(1, quantity);

    if (existing) {
      for (let i = 0; i < qtyToAdd; i++) {
        incrementItem(prod.id, prod.stockCount);
      }
    } else {
      upsertCartItem({
        id: prod.id,
        name: prod.name,
        model: prod.slug,
        price: prod.price,
        cash_price: prod.cashPrice ?? null,
        card_price: prod.cardPrice ?? null,
        quantity: Math.min(qtyToAdd, prod.stockCount),
        image: prod.image,
        alt: prod.alt,
        stock: prod.stockCount,
      });
    }

    window.dispatchEvent(new Event('cart-updated'));
    window.dispatchEvent(new Event('open-cart-drawer'));
  };

  const formattedEndsAt = useMemo(() => {
    if (!campaign.endsAt) return '';
    const [y, m, d] = campaign.endsAt.split('-');
    if (!y || !m || !d) return '';
    return `${d}/${m}/${y}`;
  }, [campaign.endsAt]);

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      {/* BANNER SUPERIOR DE LA CAMPAÑA */}
      <section className="w-full bg-[#0B0C10] text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-400 hover:text-white transition-colors mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver al inicio</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              {active && campaign.badgeText && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider ${preset.badgeClass}`}
                >
                  <Sparkles className="w-3 h-3" />
                  {campaign.badgeText}
                </span>
              )}
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-heading font-black tracking-tight">
                {campaign.pageTitle || preset.defaultTitle}
              </h1>
              <p className="text-sm sm:text-base text-neutral-400 max-w-2xl">
                {campaign.pageSubtitle || preset.defaultSubtitle}
              </p>
            </div>

            {active && formattedEndsAt && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-neutral-200 self-start md:self-auto">
                <CalendarClock className="w-4 h-4 text-amber-400" />
                <span>Promoción válida hasta el {formattedEndsAt}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10 space-y-8">
        {/* FILTROS POR DESCUENTO (moñetes interactivos estilo Black Friday) + CATEGORÍA */}
        <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `Todos (${items.length})` },
                  {
                    id: 'kits',
                    label: `Kits (${items.filter((i) => i.category === 'kits').length})`,
                  },
                  {
                    id: 'accessories',
                    label: `Accesorios (${items.filter((i) => i.category === 'accessories').length})`,
                  },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    categoryFilter === cat.id
                      ? 'bg-neutral-900 text-white shadow-sm'
                      : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <span className="text-xs font-semibold text-neutral-500">
              {filteredItems.length}{' '}
              {filteredItems.length === 1 ? 'oferta disponible' : 'ofertas disponibles'}
            </span>
          </div>

          {availableTiers.length > 0 && (
            <div className="pt-3 border-t border-neutral-100">
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-3">
                Filtrá por nivel de descuento
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMinDiscount(0)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all ${
                    minDiscount === 0
                      ? 'border-neutral-900 bg-neutral-900 text-white'
                      : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300'
                  }`}
                >
                  Ver todos
                </button>
                {availableTiers.map((tier) => {
                  const selected = minDiscount === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setMinDiscount(selected ? 0 : tier)}
                      className={`p-1 rounded-2xl border-2 transition-all ${
                        selected
                          ? 'border-neutral-900 scale-105 bg-neutral-50 shadow-sm'
                          : 'border-transparent hover:scale-105'
                      }`}
                      title={`Desde ${tier}% OFF`}
                    >
                      <CampaignDiscountSeal
                        discountPercent={tier}
                        presetOverride={preset}
                        size="md"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* GRILLA DE PRODUCTOS EN OFERTA */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-neutral-200 overflow-hidden"
              >
                <div className="aspect-square bg-neutral-200" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 bg-neutral-200 rounded w-3/4 mx-auto" />
                  <div className="h-6 bg-neutral-200 rounded w-1/2 mx-auto" />
                  <div className="h-9 bg-neutral-200 rounded-full mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-10 text-center space-y-3">
            <p className="text-base font-bold text-neutral-900">
              No hay ofertas con ese filtro en este momento.
            </p>
            <button
              type="button"
              onClick={() => {
                setMinDiscount(0);
                setCategoryFilter('all');
              }}
              className="inline-flex items-center px-4 py-2 rounded-full bg-neutral-900 text-white text-xs font-bold"
            >
              Ver todas las ofertas
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {filteredItems.map((item) => (
              <ProductCard
                key={item.id}
                {...item}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
