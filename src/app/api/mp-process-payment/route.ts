import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { signOrderLookupToken } from '@/lib/orders/orderLookupToken';
import { applyOrderStockOnce } from '@/lib/stock/applyOrderStockOnce';
import { sendOrderConfirmationEmail } from '@/lib/email/sendOrderStatusEmail';
import { notifyMatchbotCommerceEvent } from '@/lib/integrations/matchbotCommerce';
import { applyRateLimit, getClientIp } from '@/lib/rateLimit/apply';
import { getMpPreferenceLimiter } from '@/lib/rateLimit/limiters';
import { getMpPaymentMessage, mpProcessApiErrors } from '@/messages/mpPaymentMessages';

export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface ProcessPaymentBody {
  orderId?: string;
  token?: string;
  payment_method_id?: string;
  issuer_id?: string | number | null;
  installments?: number;
  payer?: {
    email?: string;
    identification?: {
      type?: string;
      number?: string;
    };
  };
}

export async function POST(request: Request) {
  try {
    const { blockedResponse } = await applyRateLimit(getClientIp(request), [
      getMpPreferenceLimiter(),
    ]);
    if (blockedResponse) return blockedResponse;

    const accessToken = process.env.MP_ACCESS_TOKEN;
    if (!accessToken) {
      console.error('[mp-process-payment] Falta MP_ACCESS_TOKEN');
      return NextResponse.json({ error: mpProcessApiErrors.missingToken }, { status: 500 });
    }

    const body = (await request.json().catch(() => null)) as ProcessPaymentBody | null;
    const orderId = String(body?.orderId || '').trim();
    const token = String(body?.token || '').trim();
    const paymentMethodId = String(body?.payment_method_id || '').trim();
    const installmentsRaw = Number(body?.installments ?? 1);
    const installments =
      Number.isFinite(installmentsRaw) && installmentsRaw >= 1
        ? Math.min(24, Math.floor(installmentsRaw))
        : 1;

    if (!orderId || !UUID_RE.test(orderId) || !token || !paymentMethodId) {
      return NextResponse.json({ error: mpProcessApiErrors.invalidPayload }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .select(
        'id, order_number, subtotal, shipping_cost, total, payment_status, order_status, delivery_method, tracking_number, created_at, customer_email, customer_name, matchbot_intent_id'
      )
      .eq('id', orderId)
      .single();

    if (orderErr || !order) {
      return NextResponse.json({ error: mpProcessApiErrors.orderNotFound }, { status: 404 });
    }

    if (order.payment_status === 'completed') {
      return NextResponse.json({ error: mpProcessApiErrors.orderAlreadyPaid }, { status: 409 });
    }

    if (order.payment_status === 'refunded' || order.order_status === 'cancelled') {
      return NextResponse.json({ error: mpProcessApiErrors.orderNotPayable }, { status: 409 });
    }

    // Monto autoritativo siempre desde la base de datos (nunca del cliente).
    const transactionAmount = Number(order.total);
    if (!Number.isFinite(transactionAmount) || transactionAmount <= 0) {
      return NextResponse.json({ error: mpProcessApiErrors.invalidAmount }, { status: 400 });
    }

    const payerEmail = String(body?.payer?.email || order.customer_email || '').trim();
    if (!payerEmail || !payerEmail.includes('@')) {
      return NextResponse.json({ error: mpProcessApiErrors.invalidPayload }, { status: 400 });
    }

    const payerPayload: Record<string, any> = { email: payerEmail };
    const idType = body?.payer?.identification?.type?.trim();
    const idNumber = body?.payer?.identification?.number?.trim();
    if (idType && idNumber) {
      payerPayload.identification = { type: idType, number: idNumber };
    }

    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.SITE_URL ||
      ''
    ).replace(/\/$/, '');

    const mpPayload: Record<string, any> = {
      transaction_amount: transactionAmount,
      token,
      description: `Pedido #${order.order_number} - POV Store Uruguay`,
      installments,
      payment_method_id: paymentMethodId,
      payer: payerPayload,
      external_reference: orderId,
      statement_descriptor: 'POV STORE UY',
      metadata: {
        order_id: orderId,
        order_number: order.order_number,
      },
    };

    if (body?.issuer_id !== undefined && body?.issuer_id !== null && String(body.issuer_id).trim() !== '') {
      const parsedIssuer = Number(body.issuer_id);
      mpPayload.issuer_id = Number.isFinite(parsedIssuer) ? parsedIssuer : body.issuer_id;
    }

    // MP rechaza notification_url con http://localhost; solo enviarla si es HTTPS público.
    if (siteUrl.startsWith('https://')) {
      mpPayload.notification_url = `${siteUrl}/api/mp-webhook`;
    }

    const idempotencyKey = `mp-brick-${orderId}-${token.slice(0, 20)}`;

    const mpResp = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(mpPayload),
    });

    const mpData = await mpResp.json().catch(() => ({}));

    if (!mpResp.ok) {
      console.error('[mp-process-payment] MP API error:', mpResp.status, JSON.stringify(mpData));
      const detailMsg =
        typeof mpData?.message === 'string' && mpData.message.trim()
          ? mpData.message
          : mpProcessApiErrors.mpRequestFailed;
      return NextResponse.json(
        { ok: false, error: detailMsg, mpStatus: mpResp.status },
        { status: mpResp.status >= 400 && mpResp.status < 500 ? 400 : 502 }
      );
    }

    const mpStatus = String(mpData?.status || 'rejected');
    const mpStatusDetail = mpData?.status_detail ? String(mpData.status_detail) : null;
    const paymentId = mpData?.id != null ? String(mpData.id) : null;
    const message = getMpPaymentMessage(mpStatus, mpStatusDetail);

    if (mpStatus === 'approved') {
      const { error: upErr } = await supabase
        .from('orders')
        .update({
          payment_status: 'completed',
          order_status: 'processing',
          payment_id: paymentId,
          mp_status: mpStatus,
          mp_status_detail: mpStatusDetail,
        })
        .eq('id', orderId);

      if (upErr) {
        console.error('[mp-process-payment] DB update error on approved:', upErr.message);
      }

      const stockResult = await applyOrderStockOnce({ supabase, orderId });
      if (!stockResult.ok) {
        console.warn('[mp-process-payment] Stock apply issue:', stockResult.reason);
      }

      // Notificaciones en paralelo (no bloqueantes) para reducir la latencia de respuesta al checkout.
      const sideEffects: Promise<unknown>[] = [
        sendOrderConfirmationEmail({
          supabase,
          order: {
            id: order.id,
            order_number: order.order_number,
            customer_email: order.customer_email,
            customer_name: order.customer_name,
            delivery_method: order.delivery_method,
            subtotal: order.subtotal != null ? Number(order.subtotal) : null,
            shipping_cost: order.shipping_cost != null ? Number(order.shipping_cost) : null,
            total: Number(order.total),
            tracking_number: order.tracking_number,
            created_at: order.created_at,
          },
        }).catch((emailErr) => {
          console.warn('[mp-process-payment] Confirmation email error:', emailErr);
        }),
      ];

      if (order.matchbot_intent_id) {
        sideEffects.push(
          notifyMatchbotCommerceEvent({
            intentId: order.matchbot_intent_id,
            event: 'paid',
            orderReference: order.order_number || orderId,
          }).catch((mbErr) => {
            console.warn('[mp-process-payment] MatchBot notify error:', mbErr);
          })
        );
      }

      await Promise.allSettled(sideEffects);

      const lookupSecret = process.env.ORDER_LOOKUP_SECRET;
      const lookupToken = lookupSecret ? signOrderLookupToken(orderId, lookupSecret) : null;

      return NextResponse.json({
        ok: true,
        status: 'approved',
        statusDetail: mpStatusDetail,
        paymentId,
        orderId,
        orderNumber: order.order_number,
        lookupToken,
        message,
      });
    }

    if (mpStatus === 'in_process' || mpStatus === 'pending' || mpStatus === 'authorized') {
      await supabase
        .from('orders')
        .update({
          payment_id: paymentId,
          mp_status: mpStatus,
          mp_status_detail: mpStatusDetail,
        })
        .eq('id', orderId);

      const lookupSecret = process.env.ORDER_LOOKUP_SECRET;
      const lookupToken = lookupSecret ? signOrderLookupToken(orderId, lookupSecret) : null;

      return NextResponse.json({
        ok: true,
        status: 'pending',
        statusDetail: mpStatusDetail,
        paymentId,
        orderId,
        orderNumber: order.order_number,
        lookupToken,
        message,
      });
    }

    // Rechazado / cancelado: mantenemos payment_status='pending' y order_status='pending'
    // para que el cliente pueda reintentar de inmediato con otra tarjeta sobre la misma orden
    // sin disparar la guarda failed -> completed del webhook.
    await supabase
      .from('orders')
      .update({
        payment_id: paymentId,
        mp_status: mpStatus,
        mp_status_detail: mpStatusDetail,
      })
      .eq('id', orderId);

    return NextResponse.json({
      ok: false,
      status: 'rejected',
      statusDetail: mpStatusDetail,
      paymentId,
      orderId,
      orderNumber: order.order_number,
      message,
    });
  } catch (e: any) {
    console.error('[mp-process-payment] Unexpected error:', e);
    return NextResponse.json(
      { ok: false, error: mpProcessApiErrors.unexpected },
      { status: 500 }
    );
  }
}
