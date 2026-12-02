// src/messages/mpPaymentMessages.ts

export const mpPaymentStatusMessages: Record<string, string> = {
  // Aprobado
  accredited: '¡Pago aprobado! Ya estamos preparando tu pedido.',

  // Pendiente / en revisión
  pending_contingency:
    'Estamos procesando tu pago. En menos de 2 días hábiles te avisamos por email el resultado.',
  pending_review_manual:
    'Tu pago está en revisión de seguridad. En menos de 2 días hábiles te confirmamos por email.',

  // Rechazos comunes de tarjeta
  cc_rejected_bad_filled_card_number:
    'Revisá el número de la tarjeta, parece haber un dígito incorrecto.',
  cc_rejected_bad_filled_date:
    'Revisá la fecha de vencimiento de la tarjeta.',
  cc_rejected_bad_filled_other:
    'Revisá los datos de la tarjeta e intentá nuevamente.',
  cc_rejected_bad_filled_security_code:
    'El código de seguridad (CVV) no es correcto. Revisalo e intentá de nuevo.',
  cc_rejected_blacklist:
    'No pudimos procesar tu pago con esta tarjeta. Probá con otra tarjeta o por transferencia.',
  cc_rejected_call_for_authorize:
    'Tenés que autorizar el pago con tu banco o emisora de tarjeta y luego volver a intentar.',
  cc_rejected_card_disabled:
    'Tu tarjeta no está activa para compras online. Contactá a tu banco o probá con otra.',
  cc_rejected_card_error:
    'No pudimos procesar tu tarjeta. Intentá nuevamente o probá con otro medio de pago.',
  cc_rejected_duplicated_payment:
    'Ya hiciste un pago por ese monto hace instantes. Si necesitás volver a pagar, usá otra tarjeta.',
  cc_rejected_high_risk:
    'El pago fue rechazado por seguridad. Probá con otra tarjeta, con tu cuenta de Mercado Pago o por transferencia.',
  cc_rejected_insufficient_amount:
    'La tarjeta no tiene saldo o límite disponible suficiente. Probá con otra tarjeta o transferencia.',
  cc_rejected_invalid_installments:
    'Tu tarjeta no procesa esa cantidad de cuotas. Elegí otra cantidad de cuotas e intentá de nuevo.',
  cc_rejected_max_attempts:
    'Superaste el límite de intentos con esta tarjeta. Probá con otra tarjeta o por transferencia.',
  cc_rejected_other_reason:
    'Tu banco rechazó el pago. Probá con otra tarjeta, autorizá la compra con tu banco o elegí transferencia.',
};

export function getMpPaymentMessage(status: string, statusDetail?: string | null): string {
  if (statusDetail && mpPaymentStatusMessages[statusDetail]) {
    return mpPaymentStatusMessages[statusDetail];
  }
  if (status === 'approved') {
    return mpPaymentStatusMessages.accredited;
  }
  if (status === 'in_process' || status === 'pending' || status === 'authorized') {
    return mpPaymentStatusMessages.pending_contingency;
  }
  return 'No pudimos procesar el pago con esa tarjeta. Verificá los datos o probá con otro medio de pago.';
}

export const mpProcessApiErrors = {
  missingToken: 'Mercado Pago no está configurado en el servidor (falta MP_ACCESS_TOKEN).',
  invalidPayload: 'Datos de pago incompletos. Verificá la tarjeta e intentá nuevamente.',
  orderNotFound: 'No encontramos el pedido. Volvé a intentarlo desde el checkout.',
  orderAlreadyPaid: 'Este pedido ya fue pagado anteriormente.',
  orderNotPayable: 'Este pedido ya no está disponible para pago.',
  invalidAmount: 'El monto del pedido no es válido.',
  mpRequestFailed: 'No pudimos comunicarnos con Mercado Pago. Intentá nuevamente en unos segundos.',
  unexpected: 'Ocurrió un error inesperado al procesar tu pago.',
};
