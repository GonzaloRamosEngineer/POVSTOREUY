import { describe, it, expect } from 'vitest';
import { resolvePriceTiers } from './priceTiers';

describe('resolvePriceTiers', () => {
  it('con los tres precios: lista tachada, MP principal, transferencia secundaria', () => {
    // Kit POV Base real: lista 13.990 / MP 12.790 / transferencia 11.290
    const t = resolvePriceTiers({
      price: 11290,
      cashPrice: 11290,
      cardPrice: 12790,
      originalPrice: 13990,
    });
    expect(t.listPrice).toBe(13990);
    expect(t.mainPrice).toBe(12790);
    expect(t.transferPrice).toBe(11290);
    expect(t.transferSavings).toBe(1500);
    expect(t.savingsAmount).toBe(1200);
    expect(t.discountPercent).toBe(9);
  });

  it('sin card_price: el principal es price y no hay línea de transferencia', () => {
    const t = resolvePriceTiers({ price: 10990, originalPrice: 13290 });
    expect(t.mainPrice).toBe(10990);
    expect(t.transferPrice).toBeNull();
    expect(t.transferSavings).toBe(0);
    expect(t.savingsAmount).toBe(2300);
  });

  it('transferencia igual o mayor que el principal: se oculta', () => {
    expect(
      resolvePriceTiers({ price: 100, cashPrice: 100, cardPrice: 100 }).transferPrice
    ).toBeNull();
    expect(
      resolvePriceTiers({ price: 100, cashPrice: 120, cardPrice: 100 }).transferPrice
    ).toBeNull();
  });

  it('sin precio de lista o lista <= principal: no hay tachado ni ahorro', () => {
    const none = resolvePriceTiers({ price: 5000, cardPrice: 5500 });
    expect(none.listPrice).toBeNull();
    expect(none.savingsAmount).toBe(0);
    expect(none.discountPercent).toBe(0);

    const lower = resolvePriceTiers({ price: 5000, cardPrice: 5500, originalPrice: 5500 });
    expect(lower.listPrice).toBeNull();
  });

  it('ignora valores nulos, cero, negativos o no numéricos', () => {
    const t = resolvePriceTiers({
      price: 8000,
      cashPrice: 0,
      cardPrice: null,
      originalPrice: Number.NaN,
    });
    expect(t.mainPrice).toBe(8000);
    expect(t.transferPrice).toBeNull();
    expect(t.listPrice).toBeNull();
  });

  it('acepta números que llegan como string desde la DB/JSON', () => {
    const t = resolvePriceTiers({
      price: 9000,
      cashPrice: '8500' as unknown as number,
      cardPrice: '9500' as unknown as number,
      originalPrice: '10000' as unknown as number,
    });
    expect(t.mainPrice).toBe(9500);
    expect(t.transferPrice).toBe(8500);
    expect(t.listPrice).toBe(10000);
  });
});
