import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Instagram,
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  Scissors,
  Search,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { DAY_LABELS, DAY_ORDER, formatCurrency } from '../../lib/whatsapp.ts';
import type { GalleryItem, Product, PublicSalonState } from '../../types/salon.ts';
import { SalonImage } from '../SalonImage.tsx';
import { BookingSection } from './BookingSection.tsx';
import { CartDrawer, type CartLine } from './CartDrawer.tsx';

export type ClientTab = 'inicio' | 'servicios' | 'equipo' | 'tienda' | 'reservas' | 'galeria';

interface ClientPortalProps {
  data: PublicSalonState;
  onRefresh: () => void;
  onEnterAdmin: () => void;
}

export function ClientPortal({ data, onRefresh, onEnterAdmin }: ClientPortalProps) {
  const [activeTab, setActiveTab] = useState<ClientTab>('inicio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [serviceCatFilter, setServiceCatFilter] = useState<string>('all');
  const [serviceSearch, setServiceSearch] = useState<string>('');
  const [productCatFilter, setProductCatFilter] = useState<string>('all');
  const [productSearch, setProductSearch] = useState<string>('');
  const [galleryFilter, setGalleryFilter] = useState<string>('all');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const [preselectedServiceId, setPreselectedServiceId] = useState<string | undefined>(undefined);
  const [preselectedProId, setPreselectedProId] = useState<string | undefined>(undefined);

  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const { settings, services, professionals, categories, products, gallery } = data;

  const serviceCategories = useMemo(() => Array.from(new Set(services.map((s) => s.category))), [services]);
  const galleryCategories = useMemo(() => Array.from(new Set(gallery.map((g) => g.category))), [gallery]);

  const featuredServices = useMemo(() => {
    const feat = services.filter((s) => s.featured);
    return (feat.length > 0 ? feat : services).slice(0, 3);
  }, [services]);

  const featuredProducts = useMemo(() => {
    const feat = products.filter((p) => p.featured);
    return (feat.length > 0 ? feat : products).slice(0, 3);
  }, [products]);

  const filteredServices = useMemo(() => {
    return services.filter((s) => {
      const catOk = serviceCatFilter === 'all' || s.category === serviceCatFilter;
      const q = serviceSearch.trim().toLowerCase();
      const textOk = !q || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [services, serviceCatFilter, serviceSearch]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catOk = productCatFilter === 'all' || p.categoryId === productCatFilter;
      const q = productSearch.trim().toLowerCase();
      const textOk = !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [products, productCatFilter, productSearch]);

  const filteredGallery = useMemo(() => {
    return gallery.filter((g) => galleryFilter === 'all' || g.category === galleryFilter);
  }, [gallery, galleryFilter]);

  const cartCount = cart.reduce((sum, l) => sum + l.quantity, 0);

  function addToCart(product: Product) {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((l) => (l.product.id === product.id ? { ...l, product, quantity: l.quantity + 1 } : l));
      }
      return [...prev, { product, quantity: 1 }];
    });
    setCartOpen(true);
  }

  function updateCartQty(productId: string, qty: number) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((l) => l.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((l) => (l.product.id === productId ? { ...l, quantity: Math.min(qty, l.product.stock) } : l))
    );
  }

  function goToBooking(srvId?: string, proId?: string) {
    setPreselectedServiceId(srvId);
    setPreselectedProId(proId);
    setActiveTab('reservas');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigateTab(tab: ClientTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function getCategoryName(categoryId: string): string {
    return categories.find((c) => c.id === categoryId)?.name || 'Colección';
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6FA] text-[#232D42]">
      {/* Top Bar Contract: 3 zones */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#EEEEEE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTab('inicio')}
            className="text-xl font-bold tracking-tight text-[#232D42] whitespace-nowrap shrink-0 flex items-center gap-2.5"
          >
            <svg className="w-7 h-7 text-[#3A57E8] shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="28" height="28" rx="8" fill="#3A57E8" fillOpacity="0.12" />
              <path d="M10 10L22 22M22 10L10 22" stroke="#3A57E8" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="16" cy="16" r="3" fill="#08B1BA" />
            </svg>
            <span>{settings.name}</span>
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#8A92A6]" aria-label="Navegación principal">
            {(
              [
                ['inicio', 'Inicio'],
                ['servicios', 'Servicios'],
                ['equipo', 'Equipo'],
                ['tienda', 'Tienda'],
                ['galeria', 'Galería'],
              ] as [ClientTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => navigateTab(key)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  activeTab === key
                    ? 'text-[#3A57E8] border-[#3A57E8] font-semibold'
                    : 'border-transparent hover:text-[#232D42]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => goToBooking()}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#3A57E8] rounded-md hover:bg-[#2E46BA] transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              Reservar cita
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-md text-[#232D42] hover:bg-[#F5F6FA]"
              aria-label="Abrir menú"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#EEEEEE] bg-white px-4 py-4 space-y-1.5">
            {(
              [
                ['inicio', 'Inicio'],
                ['servicios', 'Servicios'],
                ['equipo', 'Equipo'],
                ['tienda', 'Tienda'],
                ['galeria', 'Galería'],
                ['reservas', 'Reservar cita'],
              ] as [ClientTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => navigateTab(key)}
                className={`block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium ${
                  activeTab === key ? 'bg-[#3A57E8] text-white' : 'text-[#232D42] hover:bg-[#F5F6FA]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* 2.1 INICIO */}
        {activeTab === 'inicio' && (
          <div className="pb-16 space-y-12">
            {/* Hope UI Sweeping Blue Geometric Hero Banner + Overlapping KPI/Info Cards */}
            <section>
              <div className="hope-banner text-white pt-10 pb-20 sm:pt-12 sm:pb-24">
                {/* Geometric Hope UI wave circles */}
                <div className="absolute -right-20 -top-24 w-96 h-96 rounded-full bg-white/10 pointer-events-none" aria-hidden="true" />
                <div className="absolute right-24 -bottom-32 w-80 h-80 rounded-full bg-[#08B1BA]/25 pointer-events-none" aria-hidden="true" />
                <div className="absolute left-1/3 -top-28 w-72 h-72 rounded-full bg-white/5 pointer-events-none" aria-hidden="true" />

                <div className="relative max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <p className="text-xs font-medium text-white/80">
                      {settings.city} · {settings.tagline}
                    </p>
                    <h1 className="text-3xl sm:text-5xl font-bold leading-tight text-balance">
                      Bienvenida a {settings.name}
                    </h1>
                    <p className="text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed">
                      {settings.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => goToBooking()}
                        className="px-5 py-2.5 bg-white text-[#3A57E8] text-sm font-semibold rounded-md hover:bg-white/90 transition-colors shadow-sm"
                      >
                        Agendar una cita
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('tienda')}
                        className="px-5 py-2.5 bg-white/15 border border-white/25 text-white text-sm font-medium rounded-md hover:bg-white/25 transition-colors"
                      >
                        Explorar tienda virtual
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    <div className="rounded-lg overflow-hidden border-2 border-white/20 shadow-xl aspect-[16/10]">
                      <img
                        src="/src/assets/images/hero_salon_interior_1797468632305.jpg"
                        alt={`Interior de ${settings.name}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 4 Overlapping Bootstrap Metric / Info Cards (exact Hope UI overlap rhythm) */}
              <div className="max-w-7xl mx-auto px-4 sm:px-8 -mt-12 relative z-10">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  <div className="hope-card p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full border-[3px] border-[#3A57E8] bg-[#EEF2FF] text-[#3A57E8] flex items-center justify-center shrink-0">
                      <Scissors className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-[#8A92A6]">Servicios activos</p>
                      <p className="text-xl font-bold tabular-nums text-[#232D42]">{services.length} tratamientos</p>
                    </div>
                  </div>

                  <div className="hope-card p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full border-[3px] border-[#08B1BA] bg-[#E6F7F8] text-[#08B1BA] flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-[#8A92A6]">Especialistas</p>
                      <p className="text-xl font-bold tabular-nums text-[#232D42]">{professionals.length} profesionales</p>
                    </div>
                  </div>

                  <div className="hope-card p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full border-[3px] border-[#3A57E8] bg-[#EEF2FF] text-[#3A57E8] flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-[#8A92A6]">Tienda botánica</p>
                      <p className="text-xl font-bold tabular-nums text-[#232D42]">{products.length} productos</p>
                    </div>
                  </div>

                  <div className="hope-card p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full border-[3px] border-[#08B1BA] bg-[#E6F7F8] text-[#08B1BA] flex items-center justify-center shrink-0">
                      <CalendarDays className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-[#8A92A6]">Atención directa</p>
                      <p className="text-base font-bold text-[#232D42] truncate">{settings.phone}</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Salon Hours, Location & Contact Bootstrap Card Row */}
            <section className="max-w-7xl mx-auto px-4 sm:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="hope-card p-6 space-y-3">
                  <h2 className="text-base font-bold text-[#232D42] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#3A57E8]" /> Horarios de atención
                  </h2>
                  <div className="space-y-1.5 text-sm text-[#232D42] tabular-nums">
                    {DAY_ORDER.map((day) => {
                      const sched = settings.hours[day];
                      return (
                        <div key={day} className="flex justify-between border-b border-[#F5F6FA] pb-1">
                          <span className="text-[#8A92A6]">{DAY_LABELS[day]}</span>
                          <span className="font-medium">{sched.enabled ? `${sched.open} – ${sched.close}` : 'Cerrado'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="hope-card p-6 space-y-4">
                  <h2 className="text-base font-bold text-[#232D42] flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#08B1BA]" /> Ubicación del salón
                  </h2>
                  <p className="text-sm font-semibold text-[#232D42]">{settings.address}</p>
                  <p className="text-sm text-[#8A92A6]">{settings.city}</p>
                  <div className="pt-2 border-t border-[#EEEEEE] text-xs text-[#8A92A6]">
                    Atención con reserva previa para garantizar tu bloque horario personalizado.
                  </div>
                </div>

                <div className="hope-card p-6 space-y-4">
                  <h2 className="text-base font-bold text-[#232D42] flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#3A57E8]" /> Medios de contacto
                  </h2>
                  <div className="space-y-2.5 text-sm text-[#232D42]">
                    <p className="flex items-center gap-2.5 tabular-nums">
                      <Phone className="w-4 h-4 text-[#3A57E8]" /> {settings.phone}
                    </p>
                    <p className="flex items-center gap-2.5">
                      <Mail className="w-4 h-4 text-[#08B1BA]" /> {settings.email}
                    </p>
                    <p className="flex items-center gap-2.5">
                      <Instagram className="w-4 h-4 text-[#3A57E8]" /> {settings.instagram}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Featured Services */}
            <section className="max-w-7xl mx-auto px-4 sm:px-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#3A57E8]">Carta del Salón</p>
                  <h2 className="text-2xl font-bold text-[#232D42]">Servicios Destacados</h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTab('servicios')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3A57E8] hover:text-[#2E46BA]"
                >
                  <span>Ver catálogo</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featuredServices.map((srv) => (
                  <article key={srv.id} className="hope-card overflow-hidden flex flex-col">
                    <SalonImage src={srv.imageUrl} alt={srv.name} subtitle={srv.category} aspectClass="aspect-[4/3]" />
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <p className="text-xs text-[#8A92A6]">
                          {srv.category} · <span className="tabular-nums">{srv.durationMinutes} min</span>
                        </p>
                        <h3 className="text-lg font-bold text-[#232D42] mt-1">{srv.name}</h3>
                        <p className="text-sm text-[#8A92A6] mt-1.5 line-clamp-2">{srv.description}</p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-[#EEEEEE]">
                        <span className="text-base font-bold tabular-nums text-[#232D42]">
                          {formatCurrency(srv.price, settings.currencySymbol)}
                        </span>
                        <button
                          type="button"
                          onClick={() => goToBooking(srv.id)}
                          className="px-4 py-2 text-xs font-semibold bg-[#3A57E8] text-white rounded-md hover:bg-[#2E46BA] transition-colors"
                        >
                          Reservar
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Featured Products */}
            <section className="max-w-7xl mx-auto px-4 sm:px-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#08B1BA]">Botica de Casa</p>
                  <h2 className="text-2xl font-bold text-[#232D42]">Productos Destacados</h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTab('tienda')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3A57E8] hover:text-[#2E46BA]"
                >
                  <span>Ir a la tienda</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featuredProducts.map((prd) => (
                  <article key={prd.id} className="hope-card overflow-hidden flex flex-col">
                    <SalonImage
                      src={prd.imageUrl}
                      alt={prd.name}
                      subtitle={getCategoryName(prd.categoryId)}
                      aspectClass="aspect-[4/3]"
                    />
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <p className="text-xs text-[#8A92A6]">
                          {getCategoryName(prd.categoryId)} ·{' '}
                          <span className={prd.stock > 0 ? 'text-[#1AA053] font-medium' : 'text-[#C03221] font-medium'}>
                            {prd.stock > 0 ? `${prd.stock} disponibles` : 'Agotado'}
                          </span>
                        </p>
                        <h3 className="text-base font-bold text-[#232D42] mt-1">{prd.name}</h3>
                        <p className="text-sm text-[#8A92A6] mt-1.5 line-clamp-2">{prd.description}</p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-[#EEEEEE]">
                        <span className="text-base font-bold tabular-nums text-[#232D42]">
                          {formatCurrency(prd.price, settings.currencySymbol)}
                        </span>
                        <button
                          type="button"
                          disabled={prd.stock <= 0}
                          onClick={() => addToCart(prd)}
                          className="px-4 py-2 text-xs font-semibold bg-[#08B1BA] text-white rounded-md hover:bg-[#07969E] disabled:bg-[#E9ECEF] disabled:text-[#8A92A6] transition-colors"
                        >
                          {prd.stock > 0 ? 'Agregar a bolsa' : 'Sin stock'}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* 2.2 SERVICIOS */}
        {activeTab === 'servicios' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-6">
            <div className="hope-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#3A57E8]">Experiencias & Protocolos</p>
                <h1 className="text-3xl font-bold text-[#232D42]">Catálogo de Servicios</h1>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#8A92A6] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={serviceSearch}
                    onChange={(e) => setServiceSearch(e.target.value)}
                    placeholder="Buscar servicio..."
                    className="pl-9 pr-3 py-2 text-sm bg-[#F5F6FA] border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F5F6FA] rounded-md">
                  <button
                    type="button"
                    onClick={() => setServiceCatFilter('all')}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                      serviceCatFilter === 'all' ? 'bg-[#3A57E8] text-white shadow-sm' : 'text-[#8A92A6] hover:text-[#232D42]'
                    }`}
                  >
                    Todos
                  </button>
                  {serviceCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setServiceCatFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                        serviceCatFilter === cat ? 'bg-[#3A57E8] text-white shadow-sm' : 'text-[#8A92A6] hover:text-[#232D42]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredServices.length === 0 ? (
              <div className="hope-card py-16 text-center">
                <p className="text-xl font-bold text-[#232D42]">No se encontraron servicios</p>
                <p className="text-sm text-[#8A92A6] mt-1">Ajusta la categoría o término de búsqueda.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredServices.map((srv) => (
                  <article key={srv.id} className="hope-card overflow-hidden flex flex-col">
                    <SalonImage src={srv.imageUrl} alt={srv.name} subtitle={srv.category} aspectClass="aspect-[4/3]" />
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-[#8A92A6]">
                          <span className="font-medium text-[#3A57E8]">{srv.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3.5 h-3.5" /> {srv.durationMinutes} min
                          </span>
                        </div>
                        <h2 className="text-xl font-bold text-[#232D42] mt-1.5">{srv.name}</h2>
                        <p className="text-sm text-[#8A92A6] mt-2 leading-relaxed">{srv.description}</p>
                      </div>
                      <div className="flex items-center justify-between pt-4 border-t border-[#EEEEEE]">
                        <span className="text-lg font-bold tabular-nums text-[#232D42]">
                          {formatCurrency(srv.price, settings.currencySymbol)}
                        </span>
                        <button
                          type="button"
                          onClick={() => goToBooking(srv.id)}
                          className="px-4 py-2 text-xs font-semibold bg-[#3A57E8] text-white rounded-md hover:bg-[#2E46BA] transition-colors"
                        >
                          Reservar este servicio
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 2.3 PERFILES PROFESIONALES */}
        {activeTab === 'equipo' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-6">
            <div className="hope-card p-6">
              <p className="text-xs font-semibold text-[#08B1BA]">Especialistas del Salón</p>
              <h1 className="text-3xl font-bold text-[#232D42] mt-1">Nuestro Equipo Profesional</h1>
              <p className="text-sm text-[#8A92A6] mt-1 max-w-2xl">
                Conoce la trayectoria y especialidades de nuestros estilistas, coloristas y terapeutas habilitados para tu atención.
              </p>
            </div>

            {professionals.length === 0 ? (
              <div className="hope-card py-16 text-center">
                <p className="text-xl font-bold text-[#232D42]">Equipo en actualización</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {professionals.map((pro) => (
                  <article key={pro.id} className="hope-card overflow-hidden flex flex-col">
                    <SalonImage src={pro.imageUrl} alt={pro.name} subtitle={pro.role} aspectClass="aspect-[3/4]" />
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <p className="text-xs text-[#3A57E8] font-semibold">{pro.role}</p>
                        <h2 className="text-xl font-bold text-[#232D42] mt-1">{pro.name}</h2>
                        <p className="text-sm text-[#8A92A6] mt-2 leading-relaxed">{pro.bio}</p>
                        {pro.specialties.length > 0 && (
                          <p className="text-xs text-[#8A92A6] mt-3">
                            Especialidades: <span className="text-[#232D42] font-medium">{pro.specialties.join(' · ')}</span>
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[#EEEEEE] flex items-center justify-between gap-3">
                        <span
                          className={`text-xs font-semibold ${
                            pro.availableForBooking ? 'text-[#1AA053]' : 'text-[#8A92A6]'
                          }`}
                        >
                          {pro.availableForBooking ? 'Habilitado para reservas' : 'Agenda cerrada temporalmente'}
                        </span>
                        {pro.availableForBooking && (
                          <button
                            type="button"
                            onClick={() => goToBooking(undefined, pro.id)}
                            className="px-4 py-2 text-xs font-semibold bg-[#3A57E8] text-white rounded-md hover:bg-[#2E46BA] transition-colors whitespace-nowrap"
                          >
                            Agendar cita
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 2.4 TIENDA VIRTUAL */}
        {activeTab === 'tienda' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-6">
            <div className="hope-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#08B1BA]">Botica & Cuidado en Casa</p>
                <h1 className="text-3xl font-bold text-[#232D42]">Tienda Virtual</h1>
                <p className="text-sm text-[#8A92A6] mt-1">
                  Arma tu bolsa de compra y envía tu solicitud directamente por WhatsApp sin pagos en línea.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#8A92A6] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Buscar producto..."
                    className="pl-9 pr-3 py-2 text-sm bg-[#F5F6FA] border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[#3A57E8] text-white rounded-md hover:bg-[#2E46BA] transition-colors whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Bolsa ({cartCount})</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#EEEEEE] rounded-md w-fit">
              <button
                type="button"
                onClick={() => setProductCatFilter('all')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors ${
                  productCatFilter === 'all' ? 'bg-[#3A57E8] text-white' : 'text-[#8A92A6] hover:text-[#232D42]'
                }`}
              >
                Todas las categorías
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setProductCatFilter(cat.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors ${
                    productCatFilter === cat.id ? 'bg-[#3A57E8] text-white' : 'text-[#8A92A6] hover:text-[#232D42]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="hope-card py-16 text-center">
                <p className="text-xl font-bold text-[#232D42]">No hay productos en esta selección</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((prd) => {
                  const inCartQty = cart.find((l) => l.product.id === prd.id)?.quantity || 0;
                  const outOfStock = prd.stock <= 0;
                  const lowStock = prd.stock > 0 && prd.stock <= prd.minStock;
                  return (
                    <article key={prd.id} className="hope-card overflow-hidden flex flex-col">
                      <SalonImage
                        src={prd.imageUrl}
                        alt={prd.name}
                        subtitle={getCategoryName(prd.categoryId)}
                        aspectClass="aspect-[4/3]"
                      />
                      <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                        <div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#8A92A6]">{getCategoryName(prd.categoryId)}</span>
                            <span
                              className={`font-semibold tabular-nums ${
                                outOfStock ? 'text-[#C03221]' : lowStock ? 'text-[#F16A1B]' : 'text-[#1AA053]'
                              }`}
                            >
                              {outOfStock
                                ? 'Agotado'
                                : lowStock
                                ? `Últimas ${prd.stock} u.`
                                : `Disponible · ${prd.stock} u.`}
                            </span>
                          </div>
                          <h2 className="text-lg font-bold text-[#232D42] mt-1.5">{prd.name}</h2>
                          <p className="text-sm text-[#8A92A6] mt-1.5 leading-relaxed">{prd.description}</p>
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-[#EEEEEE]">
                          <span className="text-lg font-bold tabular-nums text-[#232D42]">
                            {formatCurrency(prd.price, settings.currencySymbol)}
                          </span>
                          <button
                            type="button"
                            disabled={outOfStock || inCartQty >= prd.stock}
                            onClick={() => addToCart(prd)}
                            className="px-4 py-2 text-xs font-semibold bg-[#08B1BA] text-white rounded-md hover:bg-[#07969E] disabled:bg-[#E9ECEF] disabled:text-[#8A92A6] transition-colors"
                          >
                            {outOfStock
                              ? 'Agotado'
                              : inCartQty > 0
                              ? `En bolsa (${inCartQty})`
                              : 'Agregar al carrito'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* 2.5 RESERVAS */}
        {activeTab === 'reservas' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10">
            <BookingSection
              services={services}
              professionals={professionals}
              settings={settings}
              preselectedServiceId={preselectedServiceId}
              preselectedProfessionalId={preselectedProId}
              onReservationCreated={onRefresh}
            />
          </section>
        )}

        {/* 2.6 GALERÍA */}
        {activeTab === 'galeria' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-6">
            <div className="hope-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#3A57E8]">Portafolio del Estudio</p>
                <h1 className="text-3xl font-bold text-[#232D42]">Galería de Trabajos</h1>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F5F6FA] rounded-md">
                <button
                  type="button"
                  onClick={() => setGalleryFilter('all')}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                    galleryFilter === 'all' ? 'bg-[#3A57E8] text-white' : 'text-[#8A92A6] hover:text-[#232D42]'
                  }`}
                >
                  Todo
                </button>
                {galleryCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGalleryFilter(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                      galleryFilter === cat ? 'bg-[#3A57E8] text-white' : 'text-[#8A92A6] hover:text-[#232D42]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredGallery.length === 0 ? (
              <div className="hope-card py-16 text-center">
                <p className="text-xl font-bold text-[#232D42]">Aún no hay fotografías publicadas</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredGallery.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    className="group text-left hope-card overflow-hidden hover:border-[#3A57E8] transition-colors"
                  >
                    <SalonImage src={item.imageUrl} alt={item.title} subtitle={item.category} aspectClass="aspect-[4/3]" />
                    <div className="p-5">
                      <p className="text-xs text-[#3A57E8] font-medium">
                        {item.category}
                        {item.professionalName ? ` · Por ${item.professionalName}` : ''}
                      </p>
                      <h2 className="text-lg font-bold text-[#232D42] mt-1 group-hover:text-[#3A57E8] transition-colors">
                        {item.title}
                      </h2>
                      {item.description && <p className="text-sm text-[#8A92A6] mt-1.5 line-clamp-2">{item.description}</p>}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {cartCount > 0 && !cartOpen && (
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2.5 px-5 py-3 bg-[#3A57E8] text-white text-sm font-semibold rounded-md shadow-lg hover:bg-[#2E46BA] transition-colors"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Bolsa de compra · {cartCount}</span>
        </button>
      )}

      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-[#232D42]/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="bg-white rounded-lg max-w-3xl w-full overflow-hidden border border-[#EEEEEE] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <SalonImage src={lightboxItem.imageUrl} alt={lightboxItem.title} aspectClass="aspect-[16/10]" />
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Cerrar vista"
                className="absolute top-3 right-3 p-2 bg-white/95 rounded-md text-[#232D42] hover:bg-white shadow"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-xs font-semibold text-[#3A57E8]">
                {lightboxItem.category}
                {lightboxItem.professionalName ? ` · Realizado por ${lightboxItem.professionalName}` : ''}
              </p>
              <h3 className="text-2xl font-bold text-[#232D42] mt-1">{lightboxItem.title}</h3>
              {lightboxItem.description && <p className="text-sm text-[#8A92A6] mt-2">{lightboxItem.description}</p>}
            </div>
          </div>
        </div>
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        settings={settings}
        onUpdateQty={updateCartQty}
        onRemoveItem={(id) => setCart((prev) => prev.filter((l) => l.product.id !== id))}
        onClearCart={() => setCart([])}
        onOrderCreated={onRefresh}
      />

      <footer className="border-t border-[#EEEEEE] bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-lg font-bold text-[#232D42]">{settings.name}</p>
            <p className="text-xs text-[#8A92A6]">
              {settings.address} · {settings.city} · {settings.phone}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#8A92A6]">
            <button type="button" onClick={() => navigateTab('servicios')} className="hover:text-[#3A57E8]">
              Servicios
            </button>
            <button type="button" onClick={() => navigateTab('tienda')} className="hover:text-[#3A57E8]">
              Tienda Virtual
            </button>
            <button type="button" onClick={() => navigateTab('reservas')} className="hover:text-[#3A57E8]">
              Reservas
            </button>
            <button
              type="button"
              onClick={onEnterAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#EEF2FF] text-[#3A57E8] font-semibold hover:bg-[#3A57E8] hover:text-white transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Acceso Administración</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
