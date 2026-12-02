import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockUpdateEq = vi.fn();
const mockUpdate = vi.fn(() => ({ eq: mockUpdateEq }));
const mockSingle = vi.fn();
const mockSelectEq = vi.fn(() => ({ single: mockSingle }));
const mockSelect = vi.fn(() => ({ eq: mockSelectEq }));
const mockFrom = vi.fn(() => ({
  select: mockSelect,
  update: mockUpdate,
}));

vi.mock('@/lib/supabaseAdmin', () => ({
  getSupabaseAdmin: () => ({ from: mockFrom }),
}));

const mockApplyStock = vi.fn();
vi.mock('@/lib/stock/applyOrderStockOnce', () => ({
  applyOrderStockOnce: (...args: any[]) => mockApplyStock(...args),
}));

const mockSendEmail = vi.fn();
vi.mock('@/lib/email/sendOrderStatusEmail', () => ({
  sendOrderConfirmationEmail: (...args: any[]) => mockSendEmail(...args),
}));

const mockNotifyMatchbot = vi.fn();
vi.mock('@/lib/integrations/matchbotCommerce', () => ({
  notifyMatchbotCommerceEvent: (...args: any[]) => mockNotifyMatchbot(...args),
}));

vi.mock('@/lib/rateLimit/apply', () => ({
  applyRateLimit: vi.fn(async () => ({ blockedResponse: null })),
  getClientIp: vi.fn(() => '127.0.0.1'),
}));

vi.mock('@/lib/rateLimit/limiters', () => ({
  getMpPreferenceLimiter: vi.fn(() => ({})),
}));

import { POST } from './route';

const VALID_ORDER_ID = '11111111-1111-4111-8111-111111111111';

function buildOrder(overrides: Record<string, any> = {}) {
  return {
    id: VALID_ORDER_ID,
    order_number: 'POV-2026-0042',
    subtotal: 10990,
    shipping_cost: 0,
    total: 10990,
    payment_status: 'pending',
    order_status: 'pending',
    delivery_method: 'delivery',
    tracking_number: null,
    created_at: '2026-12-01T12:00:00Z',
    customer_email: 'cliente@povstore.uy',
    customer_name: 'Juan Pérez',
    matchbot_intent_id: null,
    ...overrides,
  };
}

function makeRequest(body: Record<string, any>) {
  return new Request('http://localhost:4028/api/mp-process-payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/mp-process-payment', () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.MP_ACCESS_TOKEN = 'TEST-mp-access-token';
    process.env.ORDER_LOOKUP_SECRET = 'test-lookup-secret-32chars-minimum!!';
    process.env.NEXT_PUBLIC_SITE_URL = 'https://povstore.uy';
    mockUpdateEq.mockResolvedValue({ error: null });
    mockApplyStock.mockResolvedValue({ ok: true, no_op: false });
    mockSendEmail.mockResolvedValue({ sent: true });
    mockNotifyMatchbot.mockResolvedValue(true);
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
  });

  it('rejects invalid payload with 400', async () => {
    const res = await POST(makeRequest({ orderId: 'not-a-uuid', token: '' }));
    expect(res.status).toBe(400);
  });

  it('returns 404 when order does not exist', async () => {
    mockSingle.mockResolvedValueOnce({ data: null, error: { message: 'Not found' } });
    const res = await POST(
      makeRequest({
        orderId: VALID_ORDER_ID,
        token: 'card-token-123',
        payment_method_id: 'visa',
        installments: 1,
      })
    );
    expect(res.status).toBe(404);
  });

  it('returns 409 when order is already completed', async () => {
    mockSingle.mockResolvedValueOnce({
      data: buildOrder({ payment_status: 'completed' }),
      error: null,
    });
    const res = await POST(
      makeRequest({
        orderId: VALID_ORDER_ID,
        token: 'card-token-123',
        payment_method_id: 'visa',
        installments: 1,
      })
    );
    expect(res.status).toBe(409);
  });

  it('approves payment using DB total, applies stock, sends email and returns lookupToken', async () => {
    mockSingle.mockResolvedValueOnce({
      data: buildOrder({ matchbot_intent_id: 'intent-99' }),
      error: null,
    });

    const fetchMock = vi.fn(async (_url: any, init: any) => {
      const sentBody = JSON.parse(init.body);
      // Authoritative amount from DB, not client!
      expect(sentBody.transaction_amount).toBe(10990);
      expect(sentBody.external_reference).toBe(VALID_ORDER_ID);
      expect(sentBody.notification_url).toBe('https://povstore.uy/api/mp-webhook');
      return new Response(
        JSON.stringify({
          id: 987654321,
          status: 'approved',
          status_detail: 'accredited',
        }),
        { status: 201 }
      );
    });
    global.fetch = fetchMock as any;

    const res = await POST(
      makeRequest({
        orderId: VALID_ORDER_ID,
        token: 'card-token-approved-abc',
        payment_method_id: 'visa',
        issuer_id: '25',
        installments: 6,
        payer: { email: 'cliente@povstore.uy' },
      })
    );

    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.status).toBe('approved');
    expect(data.paymentId).toBe('987654321');
    expect(data.lookupToken).toBeTruthy();

    expect(mockUpdate).toHaveBeenCalledWith({
      payment_status: 'completed',
      order_status: 'processing',
      payment_id: '987654321',
      mp_status: 'approved',
      mp_status_detail: 'accredited',
    });
    expect(mockApplyStock).toHaveBeenCalledWith({ supabase: expect.anything(), orderId: VALID_ORDER_ID });
    expect(mockSendEmail).toHaveBeenCalledTimes(1);
    expect(mockNotifyMatchbot).toHaveBeenCalledWith({
      intentId: 'intent-99',
      event: 'paid',
      orderReference: 'POV-2026-0042',
    });
  });

  it('handles pending/in_process cleanly without marking completed', async () => {
    mockSingle.mockResolvedValueOnce({ data: buildOrder(), error: null });
    global.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          id: 111222,
          status: 'in_process',
          status_detail: 'pending_review_manual',
        }),
        { status: 201 }
      )
    ) as any;

    const res = await POST(
      makeRequest({
        orderId: VALID_ORDER_ID,
        token: 'card-token-pending',
        payment_method_id: 'master',
        installments: 1,
      })
    );

    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.status).toBe('pending');
    expect(data.lookupToken).toBeTruthy();
    expect(mockApplyStock).not.toHaveBeenCalled();
    expect(mockUpdate).toHaveBeenCalledWith({
      payment_id: '111222',
      mp_status: 'in_process',
      mp_status_detail: 'pending_review_manual',
    });
  });

  it('handles rejected card with clear Spanish message and keeps order retryable (pending)', async () => {
    mockSingle.mockResolvedValueOnce({ data: buildOrder(), error: null });
    global.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          id: 333444,
          status: 'rejected',
          status_detail: 'cc_rejected_insufficient_amount',
        }),
        { status: 201 }
      )
    ) as any;

    const res = await POST(
      makeRequest({
        orderId: VALID_ORDER_ID,
        token: 'card-token-rejected',
        payment_method_id: 'visa',
        installments: 3,
      })
    );

    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.ok).toBe(false);
    expect(data.status).toBe('rejected');
    expect(data.statusDetail).toBe('cc_rejected_insufficient_amount');
    expect(data.message).toContain('saldo o límite');
    // Crucial: payment_status and order_status are NOT set to failed/cancelled so user can retry!
    expect(mockUpdate).toHaveBeenCalledWith({
      payment_id: '333444',
      mp_status: 'rejected',
      mp_status_detail: 'cc_rejected_insufficient_amount',
    });
    expect(mockApplyStock).not.toHaveBeenCalled();
  });
});
