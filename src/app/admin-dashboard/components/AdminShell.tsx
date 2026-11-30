'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  PlusCircle,
  Sparkles,
} from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: '/admin-dashboard',
    label: 'Resumen',
    shortLabel: 'Resumen',
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: '/admin-dashboard/inventory',
    label: 'Inventario y Kits',
    shortLabel: 'Inventario',
    icon: Package,
  },
  {
    href: '/admin-dashboard/hero',
    label: 'Portada y Marquee',
    shortLabel: 'Portada',
    icon: Sparkles,
  },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname?.startsWith(`${item.href}/`);
  };

  const handleSignOut = async () => {
    try {
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
    } catch {
      // ignore sign-out error
    }
    router.push('/admin-login');
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-neutral-900">
      {/* Navegación móvil (pills horizontales rápidas) */}
      <div className="lg:hidden sticky top-16 z-30 bg-white border-b border-neutral-200 px-3 py-2.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex items-center gap-2 min-w-max">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.shortLabel}
              </Link>
            );
          })}
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-900"
          >
            Tienda
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>

      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 flex-shrink-0 bg-white border-r border-neutral-200/80">
          <div className="sticky top-[102px] flex flex-col justify-between h-[calc(100vh-102px)] p-4">
            <div className="space-y-6">
              <div className="px-2.5 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-400">
                  Gestión de Tienda
                </p>
                <p className="text-sm font-extrabold text-neutral-900 mt-0.5">
                  POV Store Admin
                </p>
              </div>

              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const active = isActive(item);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                        active
                          ? 'bg-red-50 text-red-700 ring-1 ring-red-200/80'
                          : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 flex-shrink-0 ${
                          active ? 'text-red-600' : 'text-neutral-400'
                        }`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="pt-4 border-t border-neutral-100 space-y-1">
                <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                  Accesos directos
                </p>
                <Link
                  href="/admin-dashboard/inventory/new"
                  className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 transition-colors"
                >
                  <PlusCircle className="w-4 h-4 text-neutral-400" />
                  <span>Nuevo producto</span>
                </Link>
                <Link
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-neutral-400" />
                  <span>Ver tienda en vivo</span>
                </Link>
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-100">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-neutral-500 hover:bg-red-50 hover:text-red-700 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Contenido principal */}
        <div className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <div className="max-w-[1280px] mx-auto">{children}</div>
        </div>
      </div>
    </div>
  );
}
