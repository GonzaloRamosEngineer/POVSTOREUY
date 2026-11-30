// src/messages/priceMessages.ts
//
// Copy del desglose de precios (card, página de producto, filas de kits).
// El número grande siempre es el de Mercado Pago; el de transferencia va con
// su etiqueta. No hardcodear estos textos en los componentes.

export const priceMessages = {
  listPrice: 'Precio de lista',
  mercadoPagoLabel: 'con Mercado Pago',
  transferShort: 'por transferencia',
  transferLong: 'Transferencia bancaria',
  installments: 'Hasta 12 cuotas sin interés con Mercado Pago',
  savings: (amount: string) => `Ahorrás $U ${amount}`,
  transferSavings: (amount: string) => `ahorrás $U ${amount}`,
} as const;
