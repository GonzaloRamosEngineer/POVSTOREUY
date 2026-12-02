'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Icon from '@/components/ui/AppIcon';
import AppImage from '@/components/ui/AppImage';
import { readCart, CartItem, clearCart, updateQty, removeItem } from '@/lib/cart';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient'; 
import { Camera, Bike, Dog, Mountain, Package, Zap, Video, Truck, Minus, Plus, Trash2, ArrowRight, Landmark } from 'lucide-react';
import { globalMessages } from '@/messages/globalMessages';
import MarqueeBanner from '@/app/homepage/components/MarqueeBanner';
import { PovLogoMark, useCampaign } from '@/components/campaign/CampaignProvider';
import { resolvePriceTiers } from '@/lib/pricing/priceTiers';
import type { HeroMarqueeConfig } from '@/lib/hero/heroConfig';

interface HeaderProps {
  isAdminMode?: boolean;
  marqueeConfig?: HeroMarqueeConfig;
}

interface MenuKit {
    id: string;
    name: string;
    tagline: string;
    url: string;
    image: string;
}

const getSmartIcon = (name: string, className: string) => {
  const lower = name.toLowerCase();
  if (lower.includes('moto')) return <Bike className={className} />;
  if (lower.includes('mascota') || lower.includes('perro') || lower.includes('gato')) return <Dog className={className} />;
  if (lower.includes('aventura') || lower.includes('viaje') || lower.includes('extremo')) return <Mountain className={className} />;
  if (lower.includes('creador') || lower.includes('pro') || lower.includes('vlog')) return <Zap className={className} />;
  return <Package className={className} />; 
};

const Header = ({ isAdminMode = false, marqueeConfig }: HeaderProps) => {
  const { campaign, active: hasActiveCampaign, preset: campaignPreset } = useCampaign();
  const campaignLabel = campaign.badgeText || campaignPreset.defaultBadge || 'OFERTAS';

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const [isProductsOpen, setIsProductsOpen] = useState(false);
  const [isMobileProductsOpen, setIsMobileProductsOpen] = useState(false);
  
  const [isKitsOpen, setIsKitsOpen] = useState(false);
  const [isMobileKitsOpen, setIsMobileKitsOpen] = useState(false);
  const [featuredKits, setFeaturedKits] = useState<MenuKit[]>([]);

  const [scrolled, setScrolled] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  // NUEVO ESTADO PARA NUESTRO MODAL ELEGANTE
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const supabase = useMemo(() => getSupabaseBrowserClient(), []);

  const products = [
    { 
      id: 'c98290bd-884f-49ce-9554-71a0210638f8', 
      slug: 'sjcam-c200', 
      name: 'SJCAM C200', 
      tagline: '4K & Estabilización',
      image: 'https://kdzhyalorvjqxhybtdil.supabase.co/storage/v1/object/public/products/1769698612746-gzjsukp0nyj.png'
    },
    { 
      id: '1aabfacb-5f35-4bcf-9e6d-0316483d8362', 
      slug: 'sjcam-c100plus', 
      name: 'SJCAM C100Plus', 
      tagline: 'Mini POV & Magnética',
      image: 'https://kdzhyalorvjqxhybtdil.supabase.co/storage/v1/object/public/products/1769699384843-528qlvmclfk.png'
    },
  ];

  const updateCartFromStorage = () => {
    const items = readCart();
    setCartItems(items);
  };

  useEffect(() => {
    setIsHydrated(true);
    updateCartFromStorage();
    const handleCartUpdate = () => updateCartFromStorage();
    const handleOpenDrawer = () => {
      updateCartFromStorage();
      setIsMobileMenuOpen(false);
      setIsCartOpen(true);
    };
    window.addEventListener('cart-updated', handleCartUpdate);
    window.addEventListener('open-cart-drawer', handleOpenDrawer);
    window.addEventListener('storage', handleCartUpdate);
    window.addEventListener('focus', handleCartUpdate);
    return () => {
      window.removeEventListener('cart-updated', handleCartUpdate);
      window.removeEventListener('open-cart-drawer', handleOpenDrawer);
      window.removeEventListener('storage', handleCartUpdate);
      window.removeEventListener('focus', handleCartUpdate);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (isMobileMenuOpen || isCartOpen || showClearConfirm) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isMobileMenuOpen, isCartOpen, showClearConfirm]);

  useEffect(() => {
    const fetchKits = async () => {
        const { data } = await supabase.from('products').select('id, slug, name, packs, image_url').eq('is_active', true);
        const kits: MenuKit[] = [];
        
        if (data) {
            data.forEach(p => {
                let loadedPacks: any[] = [];
                if (typeof p.packs === 'string') {
                    try { loadedPacks = JSON.parse(p.packs); } catch(e){}
                } else if (Array.isArray(p.packs)) {
                    loadedPacks = p.packs;
                }

                loadedPacks.forEach((pack: any) => {
                    if (pack.featured_in_menu) {
                        kits.push({
                            id: `${p.id}-${pack.id}`,
                            name: pack.name, 
                            tagline: pack.tagline || p.name, 
                            url: `/products/${p.slug}?pack=${pack.id}`, 
                            image: (pack.images && pack.images.length > 0) ? pack.images[0] : p.image_url
                        });
                    }
                });
            });
        }
        setFeaturedKits(kits);
    };
    fetchKits();
  }, [supabase]);

  const cartItemCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = cartItems.reduce((total, item) => {
    const tiers = resolvePriceTiers({
      price: item.price,
      cashPrice: item.cash_price,
      cardPrice: item.card_price,
    });
    return total + tiers.mainPrice * item.quantity;
  }, 0);
  const cartTransferTotal = cartItems.reduce((total, item) => {
    const tiers = resolvePriceTiers({
      price: item.price,
      cashPrice: item.cash_price,
      cardPrice: item.card_price,
    });
    return total + (tiers.transferPrice ?? tiers.mainPrice) * item.quantity;
  }, 0);
  const hasCartTransferDiscount = cartTransferTotal < cartTotal;

  // NUEVA FUNCIÓN PARA EJECUTAR EL BORRADO
  const executeClearCart = () => {
    clearCart();
    setCartItems([]);
    window.dispatchEvent(new Event('cart-updated'));
    setShowClearConfirm(false);
  };

  const handleNavigate = () => {
    setIsMobileMenuOpen(false);
    setIsCartOpen(false);
    setIsProductsOpen(false);
    setIsMobileProductsOpen(false);
    setIsKitsOpen(false);
    setIsMobileKitsOpen(false);
  };

  const showMarquee = Boolean(
    !isAdminMode && marqueeConfig?.enabled && marqueeConfig.messages.length > 0
  );

  if (!isHydrated) {
    return (
      <header className="fixed top-0 left-0 right-0 z-[100] bg-black border-b border-white/5">
        {showMarquee && <MarqueeBanner config={marqueeConfig} />}
        <div className="h-16" />
      </header>
    );
  }

  const { nav, mobileMenu, cart, header } = globalMessages;

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-300 ${
          scrolled ? 'bg-black/95 backdrop-blur-md shadow-lg border-b border-white/10' : 'bg-black border-b border-white/5'
        }`}
      >
        {showMarquee && <MarqueeBanner config={marqueeConfig} />}
        <div className="max-w-[1400px] mx-auto">
          <div className={`flex items-center justify-between px-4 lg:px-6 transition-all duration-200 ${scrolled ? 'h-14' : 'h-16'}`}>
            
            <div className="flex items-center gap-2.5 sm:gap-3">
              <Link href="/homepage" className="flex items-center gap-3 hover:opacity-80 transition-opacity" onClick={handleNavigate}>
                <div className="relative w-9 h-9 flex-shrink-0 flex items-center justify-center">
                  <PovLogoMark className="w-9 h-9" />
                </div>
                <div className="flex flex-col">
                  <span className="text-lg font-black text-white tracking-tight leading-tight">{header.brand}</span>
                  <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest leading-none">{header.country}</span>
                </div>
              </Link>

              {hasActiveCampaign && campaign.showHeaderBadge && campaignLabel && (
                <Link
                  href="/ofertas"
                  onClick={handleNavigate}
                  className={`inline-flex items-center px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md text-[9px] sm:text-[10px] font-black uppercase tracking-wider -rotate-2 hover:rotate-0 transition-transform whitespace-nowrap ${campaignPreset.badgeClass}`}
                >
                  {campaignLabel}
                </Link>
              )}
            </div>

            <nav className="hidden md:flex items-center gap-8">
              {hasActiveCampaign && campaign.showNavLink && (
                <Link
                  href="/ofertas"
                  onClick={handleNavigate}
                  className={`text-sm font-black tracking-wide uppercase transition-colors ${campaignPreset.navLinkClass}`}
                >
                  {campaignLabel}
                </Link>
              )}
              
              <div 
                className="relative h-16 flex items-center"
                onMouseEnter={() => setIsKitsOpen(true)}
                onMouseLeave={() => setIsKitsOpen(false)}
              >
                <button className={`flex items-center gap-1 text-sm font-bold tracking-wide transition-all uppercase ${isKitsOpen ? 'text-red-500' : 'text-neutral-300 hover:text-white'}`}>
                  {nav.kits}
                  <Icon name="ChevronDownIcon" size={14} className={`transition-transform duration-300 ${isKitsOpen ? 'rotate-180' : ''}`} />
                </button>

                {isKitsOpen && (
                  <div className="absolute top-full -left-4 pt-0 w-72 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="bg-neutral-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden mt-2">
                      <div className="p-2">
                        {featuredKits.length > 0 ? (
                            featuredKits.map((k) => (
                              <Link 
                                key={k.id} 
                                href={k.url} 
                                className="flex items-center gap-4 p-3 rounded-xl hover:bg-white/5 transition-colors group"
                                onClick={handleNavigate}
                              >
                                <div className="w-10 h-10 bg-neutral-800/50 rounded-xl border border-white/5 flex items-center justify-center flex-shrink-0 text-neutral-400 group-hover:text-red-500 group-hover:bg-red-500/10 transition-all duration-300">
                                    {getSmartIcon(k.name, "w-5 h-5")}
                                </div>
                                <div>
                                  <div className="text-sm font-bold text-white group-hover:text-red-500 transition-colors">{k.name}</div>
                                  <div className="text-[10px] text-neutral-500 uppercase font-bold">{k.tagline}</div>
                                </div>
                              </Link>
                            ))
                        ) : (
                            <div className="p-4 text-center text-xs font-medium text-neutral-500">
                                {nav.emptyKits}
                            </div>
                        )}
                      </div>
                      
                      <div className="border-t border-white/10 p-1">
                          <Link href="/homepage#packs-section" className="block text-center text-[10px] text-neutral-400 font-bold uppercase tracking-widest hover:text-white p-3 transition-colors" onClick={handleNavigate}>
                              {nav.viewAllKits}
                          </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div 
                className="relative h-16 flex items-center"
                onMouseEnter={() => setIsProductsOpen(true)}
                onMouseLeave={() => setIsProductsOpen(false)}
              >
                <button className={`flex items-center gap-1 text-sm font-bold tracking-wide transition-all uppercase ${isProductsOpen ? 'text-red-500' : 'text-neutral-300 hover:text-white'}`}>
                  {nav.cameras}
                  <Icon name="ChevronDownIcon" size={14} className={`transition-transform duration-300 ${isProductsOpen ? 'rotate-180' : ''}`} />
                </button>

                {isProductsOpen && (
                  <div className="absolute top-full -left-4 pt-0 w-72 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="bg-neutral-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden mt-2">
                      <div className="p-2">
                        {products.map((p) => (
                          <Link 
                            key={p.id} 
                            href={`/products/${p.slug}`} 
                            className="flex items-center gap-4 p-3 rounded-xl hover:bg-white/5 transition-colors group"
                            onClick={handleNavigate}
                          >
                            <div className="w-10 h-10 bg-neutral-800/50 rounded-xl border border-white/5 flex items-center justify-center flex-shrink-0 text-neutral-400 group-hover:text-red-500 group-hover:bg-red-500/10 transition-all duration-300">
                                <Video className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="text-sm font-bold text-white group-hover:text-red-500 transition-colors">{p.name}</div>
                              <div className="text-[10px] text-neutral-500 uppercase font-bold">{p.tagline}</div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <Link href="/accessories" className="text-sm font-bold tracking-wide text-neutral-300 hover:text-white uppercase transition-colors" onClick={handleNavigate}>
                {nav.accessories}
              </Link>
              <Link href="/support" className="text-sm font-bold tracking-wide text-neutral-300 hover:text-white uppercase transition-colors" onClick={handleNavigate}>
                {nav.support}
              </Link>
            </nav>

            <div className="flex items-center gap-4">
              <button onClick={() => setIsCartOpen(true)} className="relative p-2 text-neutral-300 hover:text-white transition-colors group">
                <Icon name="ShoppingCartIcon" size={24} />
                {cartItemCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-red-600 rounded-full ring-2 ring-black">
                    {cartItemCount > 99 ? '99+' : cartItemCount}
                  </span>
                )}
              </button>
              <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 text-neutral-300 hover:text-white">
                <Icon name="Bars3Icon" size={24} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Menú Móvil */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[150] bg-black md:hidden flex flex-col">
          <div className="flex items-center justify-between h-16 px-6 border-b border-white/10">
            <span className="text-lg font-black text-white">{mobileMenu.title}</span>
            <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-neutral-400 hover:text-white">
              <Icon name="XMarkIcon" size={28} />
            </button>
          </div>
          
          <nav className="flex-1 overflow-y-auto p-6 space-y-3">
            {hasActiveCampaign && campaign.showNavLink && (
              <Link
                href="/ofertas"
                onClick={handleNavigate}
                className={`flex items-center justify-between p-4 rounded-2xl font-black uppercase tracking-wider text-sm ${campaignPreset.badgeClass}`}
              >
                <span>{campaignLabel}</span>
                <span aria-hidden="true">→</span>
              </Link>
            )}
            
            <div className="space-y-2">
              <button 
                onClick={() => setIsMobileKitsOpen(!isMobileKitsOpen)}
                className={`w-full flex items-center justify-between p-4 rounded-2xl transition-colors ${isMobileKitsOpen ? 'bg-neutral-800' : 'bg-neutral-900'} text-white font-bold`}
              >
                <div className="flex items-center gap-4">
                  <Icon name="ArchiveBoxIcon" size={20} className={isMobileKitsOpen ? "text-red-500" : "text-neutral-400"} />
                  {mobileMenu.featuredKits}
                </div>
                <Icon name="ChevronDownIcon" size={20} className={`transition-transform duration-300 ${isMobileKitsOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {isMobileKitsOpen && (
                <div className="grid gap-2 pl-4 animate-in slide-in-from-top-2 duration-300">
                  {featuredKits.map(k => (
                    <Link key={k.id} href={k.url} className="flex items-center gap-4 p-3 rounded-2xl bg-neutral-900/50 border border-white/5 text-white group" onClick={handleNavigate}>
                      <div className="w-10 h-10 bg-neutral-800/80 rounded-xl border border-white/5 flex items-center justify-center flex-shrink-0 text-neutral-400 group-hover:text-red-500 transition-colors">
                        {getSmartIcon(k.name, "w-5 h-5")}
                      </div>
                      <span className="font-bold text-sm group-hover:text-red-500 transition-colors">{k.name}</span>
                    </Link>
                  ))}
                  <Link href="/homepage#packs-section" className="p-3 text-center text-xs font-bold text-neutral-500 hover:text-white uppercase tracking-widest transition-colors" onClick={handleNavigate}>
                      {mobileMenu.viewAll}
                  </Link>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <button 
                onClick={() => setIsMobileProductsOpen(!isMobileProductsOpen)}
                className={`w-full flex items-center justify-between p-4 rounded-2xl transition-colors ${isMobileProductsOpen ? 'bg-neutral-800' : 'bg-neutral-900'} text-white font-bold`}
              >
                <div className="flex items-center gap-4">
                  <Icon name="VideoCameraIcon" size={20} className="text-neutral-400" />
                  {nav.cameras}
                </div>
                <Icon name="ChevronDownIcon" size={20} className={`transition-transform duration-300 ${isMobileProductsOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {isMobileProductsOpen && (
                <div className="grid gap-2 pl-4 animate-in slide-in-from-top-2 duration-300">
                  {products.map(p => (
                    <Link key={p.id} href={`/products/${p.slug}`} className="flex items-center gap-4 p-3 rounded-2xl bg-neutral-900/50 border border-white/5 text-white group" onClick={handleNavigate}>
                      <div className="w-10 h-10 bg-neutral-800/80 rounded-xl border border-white/5 flex items-center justify-center flex-shrink-0 text-neutral-400 group-hover:text-red-500 transition-colors">
                        <Video className="w-5 h-5" />
                      </div>
                      <span className="font-bold text-sm group-hover:text-red-500 transition-colors">{p.name}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link href="/accessories" className="flex items-center gap-4 p-4 rounded-2xl bg-neutral-900 text-white font-bold hover:text-red-500" onClick={handleNavigate}>
              <Icon name="PlusCircleIcon" size={20} className="text-neutral-400" /> {nav.accessories}
            </Link>
            
            <Link href="/support" className="flex items-center gap-4 p-4 rounded-2xl bg-neutral-900 text-white font-bold hover:text-red-500" onClick={handleNavigate}>
              <Icon name="LifebuoyIcon" size={20} className="text-neutral-400" /> {nav.support}
            </Link>

            {isAdminMode && (
              <Link href="/admin-dashboard" className="flex items-center gap-4 p-4 rounded-2xl bg-red-950/30 text-red-500 font-bold border border-red-900/50 mt-6" onClick={handleNavigate}>
                <Icon name="Cog6ToothIcon" size={20} /> {nav.adminPanel}
              </Link>
            )}
          </nav>
        </div>
      )}

      {/* Carrito Lateral estilo e-commerce */}
      {isCartOpen && (() => {
        const FREE_SHIPPING_THRESHOLD = 2000;
        const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
        const qualifiesFreeShipping = cartTotal >= FREE_SHIPPING_THRESHOLD;
        const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - cartTotal);
        const shippingPct = Math.min(100, Math.round((cartTotal / FREE_SHIPPING_THRESHOLD) * 100));
        const shippingCost = cartItems.length === 0 || qualifiesFreeShipping ? 0 : 300;
        const estimatedFinalTotal = cartTotal + shippingCost;

        const handleStepQty = (itemId: string, nextQty: number) => {
          if (nextQty <= 0) {
            removeItem(itemId);
          } else {
            updateQty(itemId, nextQty);
          }
          updateCartFromStorage();
          window.dispatchEvent(new Event('cart-updated'));
        };

        const handleRemove = (itemId: string) => {
          removeItem(itemId);
          updateCartFromStorage();
          window.dispatchEvent(new Event('cart-updated'));
        };

        return (
          <div className="fixed inset-0 z-[110]">
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
              onClick={() => setIsCartOpen(false)}
            />
            <div className="absolute top-0 right-0 w-full sm:w-[420px] h-full bg-white text-neutral-900 shadow-2xl flex flex-col transform transition-transform duration-300">
              {/* Cabecera */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200">
                <div>
                  <h3 className="text-base font-black text-neutral-900 tracking-tight">
                    Tu carrito
                  </h3>
                  <p className="text-xs text-neutral-500">
                    {cartCount} {cartCount === 1 ? 'producto' : 'productos'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  aria-label="Cerrar carrito"
                  className="p-2 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
                >
                  <Icon name="XMarkIcon" size={20} />
                </button>
              </div>

              {/* Barra de progreso Envío Gratis */}
              {cartItems.length > 0 && (
                <div
                  className={`px-5 py-3 border-b ${
                    qualifiesFreeShipping
                      ? 'bg-emerald-50 border-emerald-200/80'
                      : 'bg-neutral-50 border-neutral-200'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Truck
                      className={`w-4 h-4 flex-shrink-0 ${
                        qualifiesFreeShipping ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    />
                    {qualifiesFreeShipping ? (
                      <span className="text-emerald-800">
                        ¡Tu compra califica para <strong>envío gratis</strong> a todo Uruguay!
                      </span>
                    ) : (
                      <span className="text-neutral-700">
                        Te faltan{' '}
                        <strong className="text-neutral-900">
                          $U {remainingForFreeShipping.toLocaleString('es-UY')}
                        </strong>{' '}
                        para envío gratis
                      </span>
                    )}
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        qualifiesFreeShipping ? 'bg-emerald-500' : 'bg-red-600'
                      }`}
                      style={{ width: `${shippingPct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Lista de ítems */}
              <div className="flex-1 overflow-y-auto px-5 py-4">
                {cartItems.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center">
                      <Icon name="ShoppingCartIcon" size={28} className="text-neutral-400" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-neutral-900 font-bold text-sm">{cart.empty}</p>
                      <p className="text-neutral-500 text-xs">
                        Explorá nuestros kits y accesorios POV 4K.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsCartOpen(false)}
                      className="px-5 py-2.5 rounded-xl bg-neutral-900 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      {cart.viewProducts}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-neutral-400 pb-1">
                      <span>Productos</span>
                      <button
                        type="button"
                        onClick={() => setShowClearConfirm(true)}
                        className="text-neutral-400 hover:text-red-600 transition-colors"
                      >
                        Vaciar
                      </button>
                    </div>

                    {cartItems.map((item) => {
                      const maxStock = item.stock ?? 99;
                      return (
                        <div
                          key={item.id}
                          className="flex gap-3 p-3 bg-white rounded-xl border border-neutral-200/80 shadow-sm"
                        >
                          <div className="relative w-16 h-16 flex-shrink-0 bg-neutral-100 rounded-lg overflow-hidden">
                            <AppImage
                              src={item.image}
                              alt={item.name}
                              className="object-cover w-full h-full"
                            />
                          </div>

                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-xs sm:text-sm font-bold text-neutral-900 leading-snug line-clamp-2">
                                {item.name}
                              </h4>
                              <button
                                type="button"
                                onClick={() => handleRemove(item.id)}
                                aria-label={`Quitar ${item.name}`}
                                className="p-1 text-neutral-400 hover:text-red-600 transition-colors flex-shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-2 mt-2">
                              {/* Stepper - 1 + */}
                              <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-neutral-50">
                                <button
                                  type="button"
                                  onClick={() => handleStepQty(item.id, item.quantity - 1)}
                                  aria-label="Restar unidad"
                                  className="w-7 h-7 flex items-center justify-center text-neutral-600 hover:text-neutral-900 transition-colors"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="w-7 text-center text-xs font-bold text-neutral-900 tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  disabled={item.quantity >= maxStock}
                                  onClick={() => handleStepQty(item.id, item.quantity + 1)}
                                  aria-label="Sumar unidad"
                                  className="w-7 h-7 flex items-center justify-center text-neutral-600 hover:text-neutral-900 disabled:opacity-30 transition-colors"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>

                              {(() => {
                                const itemTiers = resolvePriceTiers({
                                  price: item.price,
                                  cashPrice: item.cash_price,
                                  cardPrice: item.card_price,
                                });
                                return (
                                  <div className="text-right">
                                    <p className="text-sm font-mono font-extrabold text-neutral-900 leading-tight">
                                      $U {(itemTiers.mainPrice * item.quantity).toLocaleString('es-UY')}
                                    </p>
                                    {itemTiers.transferPrice !== null && (
                                      <p className="text-[10px] font-semibold text-emerald-700 leading-tight mt-0.5">
                                        $U {(itemTiers.transferPrice * item.quantity).toLocaleString('es-UY')} transf.
                                      </p>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Pie con resumen y CTAs */}
              {cartItems.length > 0 && (
                <div className="p-5 border-t border-neutral-200 bg-neutral-50 space-y-3.5">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-center justify-between text-neutral-600">
                      <span>Subtotal</span>
                      <span className="font-mono font-semibold text-neutral-900">
                        $U {cartTotal.toLocaleString('es-UY')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-neutral-600">
                      <span>Envío</span>
                      <span
                        className={`font-semibold ${
                          qualifiesFreeShipping ? 'text-emerald-600' : 'text-neutral-900 font-mono'
                        }`}
                      >
                        {qualifiesFreeShipping ? 'Gratis' : `$U ${shippingCost}`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-neutral-200">
                      <span className="font-extrabold text-neutral-900">Total estimado</span>
                      <span className="text-lg font-mono font-black text-neutral-900">
                        $U {estimatedFinalTotal.toLocaleString('es-UY')}
                      </span>
                    </div>
                    {hasCartTransferDiscount && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs text-emerald-800">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Landmark className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0" />
                          Por transferencia
                        </span>
                        <span className="font-mono font-black text-emerald-800 whitespace-nowrap">
                          $U {(cartTransferTotal + shippingCost).toLocaleString('es-UY')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-1">
                    <Link
                      href="/checkout-payment"
                      onClick={handleNavigate}
                      className={`w-full py-3.5 px-4 font-extrabold uppercase tracking-wider text-xs sm:text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 ${campaignPreset.ctaClass}`}
                    >
                      <span>Finalizar compra</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setIsCartOpen(false)}
                        className="flex-1 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-900 transition-colors"
                      >
                        Seguir comprando
                      </button>
                      <span className="text-neutral-300">·</span>
                      <Link
                        href="/shopping-cart"
                        onClick={handleNavigate}
                        className="flex-1 py-2 text-center text-xs font-semibold text-neutral-600 hover:text-neutral-900 transition-colors"
                      >
                        Ver carrito completo
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* NUEVO: MODAL ELEGANTE DE CONFIRMACIÓN PARA VACIAR CARRITO */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-neutral-900 border border-white/10 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-red-500 mb-4">
              <Icon name="ExclamationTriangleIcon" size={24} />
              <h3 className="text-lg font-black uppercase tracking-tight">{cart.clearModal.title}</h3>
            </div>
            <p className="text-sm text-neutral-400 mb-6">
              {cart.clearModal.message}
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowClearConfirm(false)} 
                className="flex-1 py-3 bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-neutral-700 transition-colors"
              >
                {cart.clearModal.cancelBtn}
              </button>
              <button 
                onClick={executeClearCart} 
                className="flex-1 py-3 bg-red-600 text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20"
              >
                {cart.clearModal.confirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;