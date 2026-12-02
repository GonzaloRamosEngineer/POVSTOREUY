// C:\Projects\POVStoreUruguay\src\lib\cart.ts

export type CartItem = {
  id: string;        // UUID real de products.id
  name: string;
  price: number;
  cash_price?: number | null;
  card_price?: number | null;
  quantity: number;
  image: string;
  alt: string;
  stock?: number;    // si está, limita cantidad
  model?: string;

  // Contrato Etapa 1 (opcional para compatibilidad legacy)
  type?: 'product' | 'pack';
  product_id?: string;
  parent_product_id?: string;
  pack_id?: string;
  price_preview?: number;
};

export type CartPaymentMethod = 'mercadopago' | 'bank_transfer';

export function cartUnitPrice(item: CartItem, paymentMethod: CartPaymentMethod): number {
  const preferred = paymentMethod === 'bank_transfer' ? item.cash_price : item.card_price;
  const parsed = Number(preferred ?? item.price);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

const CART_KEY = 'povstore_cart'; // <-- importante: unificado

function safeParse(raw: string | null): unknown {
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}


function normalizeCartItem(raw: any): CartItem | null {
  if (!raw || typeof raw !== 'object') return null;

  const id = String(raw.id || '').trim();
  const name = String(raw.name || '').trim();
  const image = String(raw.image || '').trim();
  const alt = String(raw.alt || name || '').trim();

  const price = Number(raw.price ?? 0);
  const quantity = Number(raw.quantity ?? 0);

  if (!id || !name) return null;
  if (!Number.isFinite(price) || !Number.isFinite(quantity) || quantity <= 0) return null;

  const normalized: CartItem = {
    ...raw,
    id,
    name,
    image,
    alt,
    price,
    quantity,
    stock: raw.stock != null && Number.isFinite(Number(raw.stock)) ? Number(raw.stock) : undefined,
    model: raw.model != null ? String(raw.model) : undefined,
    cash_price: raw.cash_price != null && Number.isFinite(Number(raw.cash_price)) ? Number(raw.cash_price) : null,
    card_price: raw.card_price != null && Number.isFinite(Number(raw.card_price)) ? Number(raw.card_price) : null,
  };

  if (normalized.type === 'pack') {
    normalized.parent_product_id = raw.parent_product_id ? String(raw.parent_product_id) : undefined;
    normalized.pack_id = raw.pack_id ? String(raw.pack_id) : undefined;
    normalized.price_preview = raw.price_preview != null && Number.isFinite(Number(raw.price_preview))
      ? Number(raw.price_preview)
      : normalized.price;
  } else if (normalized.type === 'product') {
    normalized.product_id = raw.product_id ? String(raw.product_id) : undefined;
  }

  return normalized;
}

export function readCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = safeParse(window.localStorage.getItem(CART_KEY));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((it: any) => normalizeCartItem(it))
      .filter(Boolean) as CartItem[];
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // localStorage bloqueado o sin cuota (modo privado / WebView / crawler)
  }
}

export function clearCart() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CART_KEY);
    window.dispatchEvent(new Event('cart-updated'));
  } catch {
    // localStorage bloqueado o inaccesible
  }
}

/**
 * Inserta o actualiza un item por id.
 * Si el item ya existe, mergea campos y mantiene clamp por stock si corresponde.
 */
export function upsertCartItem(next: CartItem) {
  const items = readCart();
  const idx = items.findIndex((i) => i.id === next.id);

  if (idx >= 0) {
    const merged = { ...items[idx], ...next };

    // clamp por stock si existe
    if (merged.stock != null) {
      merged.quantity = Math.min(merged.quantity ?? 0, merged.stock);
    }

    items[idx] = merged;
  } else {
    const item = { ...next };

    // clamp por stock si existe
    if (item.stock != null) {
      item.quantity = Math.min(item.quantity ?? 0, item.stock);
    }

    items.push(item);
  }

  writeCart(items);
}

/**
 * Suma cantidad de un item existente. Si hay stock, limita la cantidad máxima.
 */
export function incrementItem(id: string, by = 1) {
  const items = readCart();
  const idx = items.findIndex((i) => i.id === id);

  if (idx >= 0) {
    const current = items[idx];
    const max = current.stock ?? Infinity;

    items[idx] = {
      ...current,
      quantity: Math.min((current.quantity ?? 0) + by, max),
    };
  }

  writeCart(items);
}

/**
 * Actualiza la cantidad exacta. Si hay stock, limita el máximo. Si quantity <= 0, elimina.
 */
export function updateQty(id: string, quantity: number) {
  const items = readCart()
    .map((i) => {
      if (i.id !== id) return i;

      const max = i.stock ?? Infinity;
      const q = Math.max(0, Math.min(quantity, max));

      return { ...i, quantity: q };
    })
    .filter((i) => (i.quantity ?? 0) > 0);

  writeCart(items);
}

export function removeItem(id: string) {
  writeCart(readCart().filter((i) => i.id !== id));
}

/**
 * Helper recomendado: agrega al carrito o incrementa si ya existe.
 * - qty por defecto = 1
 * - Si existe stock, hace clamp.
 * - Si el item existe, mergea campos nuevos (por ej: image/alt/model/stock).
 */
export function addToCart(item: Omit<CartItem, 'quantity'> & { quantity?: number }, qty = 1) {
  const items = readCart();
  const idx = items.findIndex((i) => i.id === item.id);

  if (idx >= 0) {
    const current = items[idx];

    const merged: CartItem = {
      ...current,
      ...item,
      quantity: (current.quantity ?? 0) + (qty ?? 1),
    };

    const max = merged.stock ?? Infinity;
    merged.quantity = Math.min(merged.quantity, max);

    items[idx] = merged;
  } else {
    const initialQty = item.quantity ?? qty ?? 1;

    const next: CartItem = {
      ...(item as any),
      quantity: initialQty,
    };

    const max = next.stock ?? Infinity;
    next.quantity = Math.min(next.quantity, max);

    items.push(next);
  }

  writeCart(items);
}
