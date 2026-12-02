'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Icon from '@/components/ui/AppIcon';
import OrderSummary from './OrderSummary';
import MercadoPagoBrick, { type BrickPaymentResult } from './MercadoPagoBrick';
import BankTransferForm from './BankTransferForm';
import CustomerInfoForm from './CustomerInfoForm';
import CheckoutQuickUpsell from './CheckoutQuickUpsell';
import { cartUnitPrice, readCart, clearCart, type CartItem as CartItemType } from '@/lib/cart';
import { checkoutMessages } from '@/messages/checkoutMessages';
import { toast } from 'react-hot-toast';
import { WHATSAPP_NUMBER } from '@/config/contact';

interface OrderItem {
  id: string;
  name: string;
  model: string;
  price: number;
  quantity: number;
  image: string;
  alt: string;
}

interface CheckoutPayloadItemProduct {
  type: 'product';
  product_id: string;
  quantity: number;
}

interface CheckoutPayloadItemPack {
  type: 'pack';
  parent_product_id: string;
  pack_id: string;
  quantity: number;
}

type CheckoutPayloadItem = CheckoutPayloadItemProduct | CheckoutPayloadItemPack;

function mapCartItemsToCheckoutPayload(items: CartItemType[]): CheckoutPayloadItem[] {
  const mapped: CheckoutPayloadItem[] = [];

  for (const i of items || []) {
    const quantity = Number(i?.quantity ?? 0);
    if (!Number.isFinite(quantity) || quantity <= 0) continue;

    const rawId = String(i?.id || '');

    if (rawId.startsWith('pack::')) {
      const [, parentProductId, packId] = rawId.split('::');
      if (!parentProductId || !packId) continue;
      mapped.push({ type: 'pack', parent_product_id: parentProductId, pack_id: packId, quantity });
      continue;
    }

    const legacyPack = rawId.match(
      /^([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})-(.+)$/i
    );
    if (legacyPack) {
      mapped.push({
        type: 'pack',
        parent_product_id: legacyPack[1],
        pack_id: legacyPack[2],
        quantity,
      });
      continue;
    }

    mapped.push({ type: 'product', product_id: rawId, quantity });
  }

  return mapped;
}

interface CustomerInfo {
  email: string;
  fullName: string;
  phone: string;
  document: string;
  address: string;
  city: string;
  department: string;
  neighborhood: string;
  postalCode: string;
}

type DeliveryMethod = 'delivery' | 'pickup';
type PaymentOption = 'card_brick' | 'bank_transfer' | 'mp_pro';

const PICKUP_ADDRESS =
  'José Enrique Rodó 2219, 11200 Montevideo, Departamento de Montevideo';
const CHECKOUT_DRAFT_KEY = 'povstore_checkout_draft';

function isCustomerInfoValid(ci: CustomerInfo, method: DeliveryMethod) {
  const baseOk =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ci.email.trim()) &&
    ci.fullName.trim().length >= 3 &&
    ci.phone.trim().length >= 8;
  if (!baseOk) return false;
  if (method === 'pickup') return true;
  return (
    ci.address.trim().length >= 5 &&
    Boolean(ci.city.trim() && ci.department.trim() && ci.neighborhood.trim())
  );
}

function normalizeCustomerInfoForIdempotency(ci: CustomerInfo, deliveryMethod: DeliveryMethod) {
  return {
    email: String(ci?.email || '').trim().toLowerCase(),
    fullName: String(ci?.fullName || '').trim(),
    phone: String(ci?.phone || '').trim(),
    document: String(ci?.document || '').trim(),
    address: deliveryMethod === 'pickup' ? '' : String(ci?.address || '').trim(),
    city: deliveryMethod === 'pickup' ? '' : String(ci?.city || '').trim(),
    department: deliveryMethod === 'pickup' ? '' : String(ci?.department || '').trim(),
    neighborhood: deliveryMethod === 'pickup' ? '' : String(ci?.neighborhood || '').trim(),
    postalCode: deliveryMethod === 'pickup' ? '' : String(ci?.postalCode || '').trim(),
  };
}

function computeAttemptHash(input: string) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function generateAttemptSeed() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random()}`;
}

export default function CheckoutPaymentInteractive() {
  const router = useRouter();

  const [isHydrated, setIsHydrated] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(true);
  const [paymentOption, setPaymentOption] = useState<PaymentOption>('card_brick');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('delivery');
  const [isProcessing, setIsProcessing] = useState(false);

  const [cart, setCart] = useState<CartItemType[]>([]);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({
    email: '',
    fullName: '',
    phone: '',
    document: '',
    address: '',
    city: '',
    department: 'Montevideo',
    neighborhood: '',
    postalCode: '',
  });

  // El backend y el motor de precios distinguen 'mercadopago' (tarjeta / MP) vs 'bank_transfer'.
  const selectedPaymentMethod: 'mercadopago' | 'bank_transfer' =
    paymentOption === 'bank_transfer' ? 'bank_transfer' : 'mercadopago';

  useEffect(() => {
    setCart(readCart());
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSummaryExpanded(false);
    }

    // Restaurar borrador de datos del cliente (útil si vuelve desde Mercado Pago o cambia de método)
    try {
      const rawDraft = window.sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
      if (rawDraft) {
        const parsed = JSON.parse(rawDraft) as {
          customerInfo?: Partial<CustomerInfo>;
          deliveryMethod?: DeliveryMethod;
        };
        const restoredDelivery: DeliveryMethod =
          parsed?.deliveryMethod === 'pickup' ? 'pickup' : 'delivery';
        const restoredCustomer: CustomerInfo = {
          email: parsed?.customerInfo?.email || '',
          fullName: parsed?.customerInfo?.fullName || '',
          phone: parsed?.customerInfo?.phone || '',
          document: parsed?.customerInfo?.document || '',
          address: parsed?.customerInfo?.address || '',
          city: parsed?.customerInfo?.city || '',
          department: parsed?.customerInfo?.department || 'Montevideo',
          neighborhood: parsed?.customerInfo?.neighborhood || '',
          postalCode: parsed?.customerInfo?.postalCode || '',
        };
        setDeliveryMethod(restoredDelivery);
        setCustomerInfo(restoredCustomer);

        const params = new URLSearchParams(window.location.search);
        if (params.get('step') === '2' && isCustomerInfoValid(restoredCustomer, restoredDelivery)) {
          setStep(2);
        }
      }
    } catch {
      // sessionStorage bloqueado o corrupto — seguimos con formulario vacío
    }

    setIsHydrated(true);

    const matchbotToken = window.sessionStorage.getItem('povstore_matchbot_intent_token');
    if (matchbotToken && !window.sessionStorage.getItem('povstore_matchbot_checkout_started')) {
      window.sessionStorage.setItem('povstore_matchbot_checkout_started', '1');
      void fetch('/api/integrations/matchbot/checkout-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: matchbotToken, event: 'checkout_started' }),
        keepalive: true,
      });
    }
  }, []);

  // Persistir borrador mientras el usuario completa el checkout en esta pestaña
  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.sessionStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({ customerInfo, deliveryMethod })
      );
    } catch {
      // ignore
    }
  }, [isHydrated, customerInfo, deliveryMethod]);

  const refreshCart = useCallback(() => {
    setCart(readCart());
  }, []);

  const orderItems: OrderItem[] = useMemo(() => {
    return (cart || []).map((it) => ({
      id: it.id,
      name: it.name,
      model: it.model || '',
      price: cartUnitPrice(it, selectedPaymentMethod),
      quantity: it.quantity,
      image: it.image,
      alt: it.alt,
    }));
  }, [cart, selectedPaymentMethod]);

  const subtotal = useMemo(
    () => orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [orderItems]
  );

  const cardSubtotal = useMemo(
    () => (cart || []).reduce((sum, it) => sum + cartUnitPrice(it, 'mercadopago') * it.quantity, 0),
    [cart]
  );

  const transferSubtotal = useMemo(
    () =>
      (cart || []).reduce((sum, it) => sum + cartUnitPrice(it, 'bank_transfer') * it.quantity, 0),
    [cart]
  );

  const savingsVsCard = Math.max(0, cardSubtotal - transferSubtotal);

  const shipping = useMemo(() => {
    if (deliveryMethod === 'pickup') return 0;
    return subtotal >= 2000 ? 0 : 300;
  }, [deliveryMethod, subtotal]);

  const total = subtotal + shipping;

  const checkoutPayloadItems = useMemo(() => mapCartItemsToCheckoutPayload(cart), [cart]);

  const attemptFingerprint = useMemo(() => {
    const normalizedItems = [...checkoutPayloadItems]
      .map((it) =>
        it.type === 'product'
          ? `product:${it.product_id}:${Number(it.quantity || 0)}`
          : `pack:${it.parent_product_id}:${it.pack_id}:${Number(it.quantity || 0)}`
      )
      .sort();

    const payload = {
      items: normalizedItems,
      paymentMethod: selectedPaymentMethod,
      deliveryMethod,
      customerInfo: normalizeCustomerInfoForIdempotency(customerInfo, deliveryMethod),
    };

    return JSON.stringify(payload);
  }, [checkoutPayloadItems, selectedPaymentMethod, deliveryMethod, customerInfo]);

  const attemptRef = useRef<{ fingerprint: string; seed: string } | null>(null);
  if (!attemptRef.current || attemptRef.current.fingerprint !== attemptFingerprint) {
    attemptRef.current = {
      fingerprint: attemptFingerprint,
      seed: generateAttemptSeed(),
    };
  }

  const createOrderIdempotencyKey = useMemo(() => {
    return `co-${computeAttemptHash(`${attemptRef.current?.seed || ''}::${attemptFingerprint}`)}`;
  }, [attemptFingerprint]);

  const referenceNumber = useMemo(() => {
    const year = new Date().getFullYear();
    const rand = String(Math.floor(Math.random() * 100000)).padStart(5, '0');
    return `POV${year}${rand}`;
  }, []);

  const handleCustomerInfoUpdate = (data: CustomerInfo) => setCustomerInfo(data);

  const createOrder = useCallback(async () => {
    const res = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerInfo,
        items: checkoutPayloadItems,
        paymentMethod: selectedPaymentMethod,
        deliveryMethod,
        idempotency_key: createOrderIdempotencyKey,
        expectedTotal: total,
        strictPricing: true,
        matchbotIntentToken: window.sessionStorage.getItem('povstore_matchbot_intent_token'),
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'create-order failed');

    return data as { ok: true; orderId: string; orderNumber: string; total: number };
  }, [
    customerInfo,
    checkoutPayloadItems,
    selectedPaymentMethod,
    deliveryMethod,
    createOrderIdempotencyKey,
    total,
  ]);

  async function createMpPreference(orderId: string) {
    const res = await fetch('/api/mp-preference', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'mp-preference failed');

    return data as { ok: true; initPoint?: string; sandboxInitPoint?: string };
  }

  const handleContinueToPayment = () => {
    if (!cart.length) {
      router.push('/shopping-cart');
      return;
    }
    if (!isCustomerInfoValid(customerInfo, deliveryMethod)) {
      toast.error(checkoutMessages.errors.incompleteDataMp);
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBrickSuccess = useCallback(
    (result: BrickPaymentResult) => {
      clearCart();
      try {
        window.sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
      } catch {}
      const params = new URLSearchParams({
        orderId: result.orderId,
        status: result.status === 'approved' ? 'success' : 'pending',
      });
      if (result.lookupToken) {
        params.set('token', result.lookupToken);
      }
      router.push(`/order-confirmation?${params.toString()}`);
    },
    [router]
  );

  const handlePayMercadoPagoPro = async () => {
    try {
      if (!cart.length) {
        router.push('/shopping-cart');
        return;
      }
      if (!isCustomerInfoValid(customerInfo, deliveryMethod)) {
        toast.error(checkoutMessages.errors.incompleteDataMp);
        setStep(1);
        return;
      }
      setIsProcessing(true);
      const created = await createOrder();
      const pref = await createMpPreference(created.orderId);
      const url = pref.initPoint || pref.sandboxInitPoint;
      if (!url) throw new Error('No initPoint returned by MercadoPago');
      window.location.href = url;
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || checkoutMessages.errors.mercadoPagoInit);
      setIsProcessing(false);
    }
  };

  const handleBankTransferSubmit = async () => {
    try {
      if (!cart.length) {
        router.push('/shopping-cart');
        return;
      }

      if (!isCustomerInfoValid(customerInfo, deliveryMethod)) {
        toast.error(checkoutMessages.errors.incompleteDataTransfer);
        setStep(1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setIsProcessing(true);

      const created = await createOrder();
      clearCart();
      try {
        window.sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
      } catch {}

      const whatsappNumber = WHATSAPP_NUMBER;
      const message = checkoutMessages.whatsapp.template(created.orderNumber);
      const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

      window.location.href = whatsappUrl;
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || checkoutMessages.errors.transferInit);
      setIsProcessing(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6 text-center">
        <div className="max-w-md">
          <p className="text-lg font-medium text-foreground mb-2">
            {checkoutMessages.emptyCart.title}
          </p>
          <p className="text-sm text-muted-foreground mb-6">
            {checkoutMessages.emptyCart.description}
          </p>
          <button
            type="button"
            onClick={() => router.push('/homepage')}
            className="px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-lg"
          >
            {checkoutMessages.emptyCart.button}
          </button>
        </div>
      </div>
    );
  }

  const installmentPreview = Math.round((cardSubtotal + shipping) / 12);

  return (
    <div className="min-h-screen bg-neutral-50/60">
      <div className="max-w-[1280px] mx-auto px-4 lg:px-6 py-6 lg:py-10">
        {/* Header + Stepper de 2 pasos */}
        <div className="mb-6 lg:mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-heading font-bold text-foreground tracking-tight">
              {checkoutMessages.header.title}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {step === 1
                ? 'Paso 1 de 2 · Completá tus datos y dónde recibís el pedido'
                : 'Paso 2 de 2 · Elegí cómo pagar de forma 100% segura'}
            </p>
          </div>

          <nav aria-label="Progreso de compra" className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
                step === 1
                  ? 'bg-neutral-900 text-white shadow-sm'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  step === 1 ? 'bg-white text-neutral-900' : 'bg-emerald-600 text-white'
                }`}
              >
                {step === 2 ? '✓' : '1'}
              </span>
              <span>Envío y datos</span>
            </button>

            <span className="w-5 h-px bg-neutral-300" aria-hidden="true" />

            <div
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold ${
                step === 2
                  ? 'bg-neutral-900 text-white shadow-sm'
                  : 'bg-white text-neutral-400 border border-neutral-200'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  step === 2 ? 'bg-white text-neutral-900' : 'bg-neutral-100 text-neutral-400'
                }`}
              >
                2
              </span>
              <span>Pago</span>
            </div>
          </nav>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Columna principal */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-5">
            {step === 1 ? (
              <>
                <div className="bg-card rounded-xl border border-border p-5 sm:p-6 shadow-sm">
                  <CustomerInfoForm
                    onUpdate={handleCustomerInfoUpdate}
                    initialData={customerInfo}
                    deliveryMethod={deliveryMethod}
                    pickupAddress={PICKUP_ADDRESS}
                    onDeliveryChange={setDeliveryMethod}
                  />
                </div>

                <CheckoutQuickUpsell cart={cart} onCartUpdated={refreshCart} />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => router.push('/shopping-cart')}
                    className="inline-flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors py-2"
                  >
                    <Icon name="ArrowLeftIcon" size={16} />
                    <span>Volver al carrito</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleContinueToPayment}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-base shadow-md hover:shadow-lg transition-all"
                  >
                    <span>Continuar al pago</span>
                    <Icon name="ArrowRightIcon" size={18} />
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Resumen compacto del Paso 1 con botón Editar */}
                <div className="bg-card rounded-xl border border-border p-4 sm:p-5 flex items-start justify-between gap-4 shadow-sm">
                  <div className="space-y-1 text-sm min-w-0">
                    <div className="flex items-center gap-2">
                      <Icon
                        name="CheckCircleIcon"
                        size={18}
                        className="text-emerald-600 flex-shrink-0"
                        variant="solid"
                      />
                      <span className="font-semibold text-foreground truncate">
                        {customerInfo.fullName}
                      </span>
                      <span className="text-xs text-muted-foreground hidden sm:inline">
                        · {customerInfo.email} · {customerInfo.phone}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground pl-6">
                      {deliveryMethod === 'pickup'
                        ? `Retiro en local · ${PICKUP_ADDRESS}`
                        : `Envío DAC a ${customerInfo.address}, ${customerInfo.neighborhood}, ${customerInfo.city} (${customerInfo.department})`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-semibold text-neutral-700 hover:text-neutral-950 underline underline-offset-2 flex-shrink-0"
                  >
                    Editar
                  </button>
                </div>

                {/* Selector de medio de pago (3 opciones claras) */}
                <div className="bg-card rounded-xl border border-border p-5 sm:p-6 space-y-4 shadow-sm">
                  <h2 className="text-lg font-heading font-semibold text-foreground">
                    Elegí cómo pagar
                  </h2>

                  <div className="grid grid-cols-1 gap-3">
                    {/* Opción 1: Tarjeta embebida a través de Mercado Pago */}
                    <button
                      type="button"
                      onClick={() => setPaymentOption('card_brick')}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-start gap-3.5 ${
                        paymentOption === 'card_brick'
                          ? 'border-neutral-900 bg-neutral-50/80 shadow-sm'
                          : 'border-border bg-white hover:border-neutral-300'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 flex-shrink-0 ${
                          paymentOption === 'card_brick'
                            ? 'border-neutral-900'
                            : 'border-neutral-300'
                        }`}
                      >
                        {paymentOption === 'card_brick' && (
                          <div className="w-2.5 h-2.5 rounded-full bg-neutral-900" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm sm:text-base text-foreground">
                            Tarjeta de crédito o débito · a través de Mercado Pago
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-neutral-900 text-white text-[11px] font-semibold">
                            Hasta 12 cuotas sin interés
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Visa, Oca, Mastercard, Amex, Lider, Diners · Pagás acá sin iniciar sesión (desde $U{' '}
                          {installmentPreview.toLocaleString('es-UY')}/mes)
                        </p>
                      </div>
                    </button>

                    {/* Opción 2: Transferencia Bancaria */}
                    <button
                      type="button"
                      onClick={() => setPaymentOption('bank_transfer')}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-start gap-3.5 ${
                        paymentOption === 'bank_transfer'
                          ? 'border-emerald-600 bg-emerald-50/50 shadow-sm'
                          : 'border-border bg-white hover:border-emerald-300'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 flex-shrink-0 ${
                          paymentOption === 'bank_transfer'
                            ? 'border-emerald-600'
                            : 'border-neutral-300'
                        }`}
                      >
                        {paymentOption === 'bank_transfer' && (
                          <div className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm sm:text-base text-foreground">
                            Transferencia Bancaria
                          </span>
                          {savingsVsCard > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                              Ahorrás $U {savingsVsCard.toLocaleString('es-UY')}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          BROU, Itaú, Santander o Prex · Total $U{' '}
                          {(transferSubtotal + (deliveryMethod === 'pickup' ? 0 : transferSubtotal >= 2000 ? 0 : 300)).toLocaleString('es-UY')}
                        </p>
                      </div>
                    </button>

                    {/* Opción 3: Cuenta de Mercado Pago */}
                    <button
                      type="button"
                      onClick={() => setPaymentOption('mp_pro')}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-start gap-3.5 ${
                        paymentOption === 'mp_pro'
                          ? 'border-neutral-900 bg-neutral-50/80 shadow-sm'
                          : 'border-border bg-white hover:border-neutral-300'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 flex-shrink-0 ${
                          paymentOption === 'mp_pro'
                            ? 'border-neutral-900'
                            : 'border-neutral-300'
                        }`}
                      >
                        {paymentOption === 'mp_pro' && (
                          <div className="w-2.5 h-2.5 rounded-full bg-neutral-900" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="font-semibold text-sm sm:text-base text-foreground">
                          Mercado Pago
                        </span>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Con tus tarjetas cargadas en Mercado Pago o tu dinero en cuenta. Iniciás sesión en Mercado Pago para pagar.
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Contenido del método elegido */}
                  <div className="pt-4 border-t border-border">
                    {paymentOption === 'card_brick' && (
                      <MercadoPagoBrick
                        amount={total}
                        payerEmail={customerInfo.email}
                        ensureOrder={createOrder}
                        onSuccess={handleBrickSuccess}
                        onPayWithMpWallet={handlePayMercadoPagoPro}
                        isRedirectingWallet={isProcessing}
                      />
                    )}

                    {paymentOption === 'bank_transfer' && (
                      <BankTransferForm
                        onSubmit={handleBankTransferSubmit}
                        referenceNumber={referenceNumber}
                        isProcessing={isProcessing}
                        total={total}
                        savingsVsCard={savingsVsCard}
                      />
                    )}

                    {paymentOption === 'mp_pro' && (
                      <div className="space-y-4 animate-in fade-in duration-200">
                        <div className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-neutral-50/80 p-4">
                          <Icon
                            name="InformationCircleIcon"
                            size={20}
                            className="text-neutral-600 flex-shrink-0 mt-0.5"
                          />
                          <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
                            Te llevamos al sitio seguro de Mercado Pago para que elijas cómo pagar (dinero en cuenta o tus tarjetas guardadas). Al terminar volvés a la tienda.
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={handlePayMercadoPagoPro}
                          className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-base shadow-md transition-all disabled:opacity-60 disabled:cursor-wait"
                        >
                          {isProcessing ? (
                            <>
                              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              <span>Abriendo Mercado Pago...</span>
                            </>
                          ) : (
                            <>
                              <span>Continuar a Mercado Pago</span>
                              <Icon name="ArrowRightIcon" size={18} />
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Columna lateral: Resumen sticky */}
          <div className="lg:col-span-5 xl:col-span-4">
            <div className="lg:sticky lg:top-24">
              <OrderSummary
                items={orderItems}
                subtotal={subtotal}
                shipping={shipping}
                total={total}
                isExpanded={isSummaryExpanded}
                onToggle={() => setIsSummaryExpanded(!isSummaryExpanded)}
                deliveryMethod={deliveryMethod}
                pickupAddress={PICKUP_ADDRESS}
                paymentMethod={selectedPaymentMethod}
                savingsVsCard={savingsVsCard}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
