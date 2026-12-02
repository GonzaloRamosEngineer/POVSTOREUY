'use client';

import { useEffect, useState } from 'react';
import Icon from '@/components/ui/AppIcon';
import { addToCart, type CartItem } from '@/lib/cart';
import { resolvePriceTiers } from '@/lib/pricing/priceTiers';

interface AccessorySuggestion {
  id: string;
  name: string;
  model: string;
  price: number;
  cash_price: number | null;
  card_price: number | null;
  image_url: string;
  stock_count: number;
  category?: string;
}

interface CheckoutQuickUpsellProps {
  cart: CartItem[];
  onCartUpdated: () => void;
}

export default function CheckoutQuickUpsell({ cart, onCartUpdated }: CheckoutQuickUpsellProps) {
  const [items, setItems] = useState<AccessorySuggestion[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/products')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const list: any[] = Array.isArray(data) ? data : data?.products || [];
        const accessories = list
          .filter((p) => {
            const cat = String(p?.category || '').toLowerCase();
            const isAccessory = cat === 'accessories' || cat === 'accesorios' || cat === 'accesorio';
            const inStock = Number(p?.stock_count ?? 0) > 0;
            const isActive = p?.is_active !== false;
            return isAccessory && inStock && isActive;
          })
          .map((p) => ({
            id: String(p.id),
            name: String(p.name || 'Accesorio'),
            model: String(p.model || ''),
            price: Number(p.price || 0),
            cash_price: p.cash_price != null ? Number(p.cash_price) : null,
            card_price: p.card_price != null ? Number(p.card_price) : null,
            image_url: String(p.image_url || ''),
            stock_count: Number(p.stock_count || 0),
            category: p.category,
          }));
        setItems(accessories);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const cartIds = new Set(cart.map((c) => c.id));
  const suggestions = items.filter((acc) => !cartIds.has(acc.id)).slice(0, 3);

  if (suggestions.length === 0) return null;

  const handleQuickAdd = (acc: AccessorySuggestion) => {
    const tiers = resolvePriceTiers({
      price: acc.price,
      cashPrice: acc.cash_price,
      cardPrice: acc.card_price,
    });
    addToCart({
      id: acc.id,
      name: acc.name,
      model: acc.model,
      price: tiers.mainPrice,
      cash_price: tiers.transferPrice ?? tiers.mainPrice,
      card_price: tiers.mainPrice,
      quantity: 1,
      image: acc.image_url,
      alt: acc.name,
    });
    onCartUpdated();
  };

  return (
    <div className="bg-card rounded-xl border border-border p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Completá tu envío
          </p>
          <h3 className="text-sm font-heading font-semibold text-foreground">
            Sumá un accesorio antes de pagar (sin costo extra de envío)
          </h3>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {suggestions.map((acc) => {
          const tiers = resolvePriceTiers({
            price: acc.price,
            cashPrice: acc.cash_price,
            cardPrice: acc.card_price,
          });
          return (
            <div
              key={acc.id}
              className="flex sm:flex-col items-center sm:items-stretch gap-3 p-3 rounded-xl border border-border bg-neutral-50/70 hover:bg-white transition-colors"
            >
              <div className="w-14 h-14 sm:w-full sm:h-24 rounded-lg overflow-hidden bg-white border border-border flex-shrink-0 flex items-center justify-center">
                {acc.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={acc.image_url}
                    alt={acc.name}
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <Icon name="CubeIcon" size={20} className="text-neutral-400" />
                )}
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-foreground line-clamp-2 leading-snug">
                    {acc.name}
                  </p>
                  <p className="text-xs font-mono font-bold text-neutral-900 mt-1">
                    $U {tiers.mainPrice.toLocaleString('es-UY')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickAdd(acc)}
                  className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold transition-colors"
                >
                  <Icon name="PlusIcon" size={14} />
                  <span>Agregar</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
