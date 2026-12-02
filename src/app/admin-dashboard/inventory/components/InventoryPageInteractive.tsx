'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Icon from '@/components/ui/AppIcon';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import { adminFetch, AdminFetchError } from '@/lib/api/adminFetch';
import ProductTable, { type ProductRow } from './ProductTable';
import { toast } from 'react-hot-toast';

type AdminCheck = { ok: true } | { ok: false; message: string };
type InventoryFilter = 'all' | 'cameras' | 'accessories' | 'inactive';

export default function InventoryPageInteractive() {
  const router = useRouter();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);

  const [admin, setAdmin] = useState<AdminCheck | null>(null);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<InventoryFilter>('all');

  const [rows, setRows] = useState<ProductRow[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  async function verifyAdmin(): Promise<AdminCheck> {
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr) return { ok: false, message: 'No se pudo validar la sesión. Iniciá sesión nuevamente.' };
    if (!userData.user) return { ok: false, message: 'Necesitás iniciar sesión como admin.' };

    const { data: profile, error: pErr } = await supabase
      .from('user_profiles')
      .select('id, role')
      .eq('id', userData.user.id)
      .single();

    if (pErr || !profile) return { ok: false, message: 'No se pudo obtener tu perfil admin (user_profiles + RLS).' };
    if (profile.role !== 'admin') return { ok: false, message: 'Tu usuario no tiene rol admin.' };

    return { ok: true };
  }

  async function loadProducts() {
    setLoading(true);
    setErrorMsg('');

    let query = supabase
      .from('products')
      .select(
        'id, slug, name, model, price, original_price, cash_price, card_price, stock_count, is_active, is_accessory, show_on_home, is_outlet, packs, updated_at, image_url, colors'
      )
      .order('created_at', { ascending: false });

    if (q.trim()) {
      query = query.or(`name.ilike.%${q.trim()}%,model.ilike.%${q.trim()}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error(error);
      setLoading(false);
      setErrorMsg('Error al cargar productos desde Supabase.');
      return;
    }

    const safeRows: ProductRow[] = (data || []).map((p: any) => {
      let packsArr: any[] = [];
      if (Array.isArray(p.packs)) packsArr = p.packs;
      else if (typeof p.packs === 'string') {
        try {
          const parsed = JSON.parse(p.packs);
          if (Array.isArray(parsed)) packsArr = parsed;
        } catch {}
      }

      return {
        ...p,
        colors: Array.isArray(p.colors) ? p.colors : [],
        packs_count: packsArr.length,
        stock_status: p.stock_count === 0 ? 'Sin stock' : p.stock_count <= 5 ? 'Bajo stock' : 'En stock',
      };
    });

    setRows(safeRows);
    setLoading(false);
  }

  async function onDeactivate(id: string) {
    try {
      await adminFetch(`/api/admin/products?id=${id}`, { method: 'DELETE' });
    } catch (err) {
      if (!(err instanceof AdminFetchError)) console.error(err);
    }

    const product = rows.find((r) => r.id === id);
    if (!product) return;

    const { error } = await supabase
      .from('products')
      .update({ is_active: !product.is_active })
      .eq('id', id);

    if (error) {
      toast.error('Error al actualizar estado');
      return;
    }

    toast.success(product.is_active ? 'Producto pausado' : 'Producto publicado');
    await loadProducts();
  }

  useEffect(() => {
    (async () => {
      const check = await verifyAdmin();
      setAdmin(check);
      if (check.ok) await loadProducts();
      else setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const counts = useMemo(() => {
    const cameras = rows.filter((r) => r.is_active && !r.is_accessory).length;
    const accessories = rows.filter((r) => r.is_active && r.is_accessory).length;
    const inactive = rows.filter((r) => !r.is_active || r.stock_count === 0).length;
    return { all: rows.length, cameras, accessories, inactive };
  }, [rows]);

  const filteredRows = useMemo(() => {
    if (filter === 'cameras') return rows.filter((r) => r.is_active && !r.is_accessory);
    if (filter === 'accessories') return rows.filter((r) => r.is_active && r.is_accessory);
    if (filter === 'inactive') return rows.filter((r) => !r.is_active || r.stock_count === 0);
    return rows;
  }, [rows, filter]);

  if (admin?.ok === false) {
    return (
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm">
        <h3 className="text-lg font-heading font-semibold text-neutral-900 mb-2">Acceso restringido</h3>
        <p className="text-sm text-neutral-500">{admin.message}</p>
        <div className="mt-4">
          <Link
            href="/admin-login"
            className="inline-flex items-center gap-2 px-4 py-2 bg-neutral-900 text-white rounded-xl hover:bg-neutral-800 transition-colors text-sm font-semibold"
          >
            <Icon name="ArrowRightIcon" size={16} />
            Ir a login admin
          </Link>
        </div>
      </div>
    );
  }

  const tabs: { id: InventoryFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Todos', count: counts.all },
    { id: 'cameras', label: 'Cámaras y Kits', count: counts.cameras },
    { id: 'accessories', label: 'Accesorios', count: counts.accessories },
    { id: 'inactive', label: 'Pausados / Sin stock', count: counts.inactive },
  ];

  return (
    <div className="space-y-4">
      {/* Barra superior: Tabs de filtro + Buscador + CTA */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-4 space-y-3.5">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  filter === t.id
                    ? 'bg-neutral-900 text-white shadow-sm'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    filter === t.id ? 'bg-white/20 text-white' : 'bg-white text-neutral-500'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                <Icon name="MagnifyingGlassIcon" size={16} />
              </div>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por nombre o modelo…"
                className="w-full pl-9 pr-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <button
              type="button"
              onClick={loadProducts}
              className="p-2 bg-white border border-neutral-200 hover:bg-neutral-50 rounded-xl text-neutral-600 transition-colors"
              title="Actualizar lista"
            >
              <Icon name="ArrowPathIcon" size={18} />
            </button>

            <Link
              href="/admin-dashboard/inventory/new"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors"
            >
              <Icon name="PlusIcon" size={17} />
              <span>Nuevo producto</span>
            </Link>
          </div>
        </div>
      </div>

      {errorMsg ? (
        <div className="bg-white rounded-2xl p-5 border border-red-200 border-l-4 border-l-red-500">
          <h3 className="text-sm font-semibold text-red-900 mb-1">Error</h3>
          <p className="text-xs text-red-700">{errorMsg}</p>
        </div>
      ) : null}

      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-3 sm:p-4">
        {loading ? (
          <div className="space-y-3 p-2">
            <div className="h-14 bg-neutral-100 rounded-xl animate-pulse" />
            <div className="h-14 bg-neutral-100 rounded-xl animate-pulse" />
            <div className="h-14 bg-neutral-100 rounded-xl animate-pulse" />
          </div>
        ) : (
          <ProductTable
            products={filteredRows}
            onEdit={(id) => router.push(`/admin-dashboard/inventory/${id}`)}
            onDeactivate={onDeactivate}
          />
        )}
      </div>
    </div>
  );
}
