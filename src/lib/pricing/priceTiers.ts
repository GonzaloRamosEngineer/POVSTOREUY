// src/lib/pricing/priceTiers.ts
//
// Los tres precios de un producto/kit, resueltos para MOSTRAR (no para cobrar:
// el cobro lo decide el server en create-order según el método de pago).
//
//   lista         → `original_price`, el tachado ("Precio de lista")
//   principal     → `card_price` (Mercado Pago desde la web); si no existe, `price`
//   transferencia → `cash_price`, sólo si es MENOR que el principal
//
// Regla de producto: el número grande es el de Mercado Pago. El de
// transferencia es una línea secundaria con su etiqueta. El ahorro y el % se
// calculan contra el precio principal, así el número siempre coincide con lo
// que se cobra por ese método.

export interface PriceTierInput {
  price: number;
  cashPrice?: number | null;
  cardPrice?: number | null;
  originalPrice?: number | null;
}

export interface PriceTiers {
  /** Precio tachado, o null si no hay descuento real contra el principal. */
  listPrice: number | null;
  /** Precio grande (Mercado Pago). */
  mainPrice: number;
  /** Precio por transferencia, o null si no es más barato que el principal. */
  transferPrice: number | null;
  /** Diferencia entre principal y transferencia (0 si no hay transferencia). */
  transferSavings: number;
  /** Ahorro en pesos contra el precio de lista. */
  savingsAmount: number;
  /** Ahorro en % contra el precio de lista. */
  discountPercent: number;
}

function positive(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function resolvePriceTiers(input: PriceTierInput): PriceTiers {
  const base = positive(input.price) ?? 0;
  const mainPrice = positive(input.cardPrice) ?? base;

  const cash = positive(input.cashPrice);
  const transferPrice = cash !== null && cash < mainPrice ? cash : null;

  const original = positive(input.originalPrice);
  const listPrice = original !== null && original > mainPrice ? original : null;

  return {
    listPrice,
    mainPrice,
    transferPrice,
    transferSavings: transferPrice !== null ? Math.round(mainPrice - transferPrice) : 0,
    savingsAmount: listPrice !== null ? Math.round(listPrice - mainPrice) : 0,
    discountPercent:
      listPrice !== null ? Math.round(((listPrice - mainPrice) / listPrice) * 100) : 0,
  };
}
