'use client';

import { useEffect, useState } from 'react';
import KitCarouselSection from '@/app/homepage/components/KitCarouselSection';
import type { ProductCardProps } from '@/app/homepage/components/ProductCard';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import { readCart, upsertCartItem, incrementItem } from '@/lib/cart';

interface ProductRelatedSectionProps {
  currentProductId: string;
}

export default function ProductRelatedSection({
  currentProductId,
}: ProductRelatedSectionProps) {
  const [items, setItems] = useState<ProductCardProps[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase
        .from('products')
        .select('id, slug, name, model, price, original_price, cash_price, card_price, image_url, stock_count, is_active, is_accessory')
        .eq('is_active', true)
        .eq('is_accessory', true)
        .neq('id', currentProductId)
        .order('price', { ascending: true });

      if (!active || error || !data) return;

      const mapped: ProductCardProps[] = data.map((p: any) => ({
        id: p.id,
        slug: p.slug && p.slug.trim() ? p.slug : p.id,
        name: p.name,
        price: Number(p.price),
        originalPrice: p.original_price != null ? Number(p.original_price) : undefined,
        cashPrice: p.cash_price != null ? Number(p.cash_price) : null,
        cardPrice: p.card_price != null ? Number(p.card_price) : null,
        image: p.image_url,
        alt: `${p.name} ${p.model ?? ''}`.trim(),
        features: [],
        stockCount: Math.max(0, Number(p.stock_count ?? 0)),
      }));

      setItems(mapped);
    })();

    return () => {
      active = false;
    };
  }, [currentProductId]);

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

  if (items.length === 0) return null;

  return (
    <div className="pb-12">
      <KitCarouselSection
        title="También te puede interesar"
        subtitle="Accesorios originales, soportes y memorias compatibles"
        viewAllHref="/accessories"
        items={items}
        onAddToCart={handleAddToCart}
      />
    </div>
  );
}
