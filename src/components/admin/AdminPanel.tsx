import { useState } from 'react';
import {
  ArrowLeft,
  Boxes,
  CalendarDays,
  ExternalLink,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Scissors,
  Search,
  Settings,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import type { AdminSalonState } from '../../types/salon.ts';
import { AdminDashboard } from './AdminDashboard.tsx';
import { AdminGallery, AdminSettings } from './AdminGallerySettings.tsx';
import { AdminInventory } from './AdminInventory.tsx';
import { AdminOrders } from './AdminOrders.tsx';
import { AdminCategories, AdminProducts } from './AdminProductsCategories.tsx';
import { AdminReservations } from './AdminReservations.tsx';
import { AdminProfessionals, AdminServices } from './AdminServicesProfessionals.tsx';

export type AdminSection =
  | 'dashboard'
  | 'pedidos'
  | 'reservas'
  | 'productos'
  | 'categorias'
  | 'inventario'
  | 'profesionales'
  | 'servicios'
  | 'galeria'
  | 'configuracion';

interface AdminPanelProps {
  data: AdminSalonState;
  adminEmail: string;
  onRefresh: () => void;
  onLogout: () => void;
  onExitToPortal: () => void;
}

const NAV_GROUPS: {
  group: string;
  items: { id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }[];
}[] = [
  {
    group: 'Principal',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    group: 'Operación',
    items: [
      { id: 'pedidos', label: 'Pedidos', icon: ShoppingBag },
      { id: 'reservas', label: 'Reservas', icon: CalendarDays },
      { id: 'inventario', label: 'Inventario', icon: Boxes },
    ],
  },
  {
    group: 'Catálogo & Sitio',
    items: [
      { id: 'productos', label: 'Productos', icon: Package },
      { id: 'categorias', label: 'Categorías', icon: FolderTree },
      { id: 'profesionales', label: 'Profesionales', icon: Users },
      { id: 'servicios', label: 'Servicios', icon: Scissors },
      { id: 'galeria', label: 'Galería', icon: ImageIcon },
      { id: 'configuracion', label: 'Configuración', icon: Settings },
    ],
  },
];

export function AdminPanel({ data, adminEmail, onRefresh, onLogout, onExitToPortal }: AdminPanelProps) {
  const [section, setSection] = useState<AdminSection>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickJump, setQuickJump] = useState('');

  const pendingOrdersCount = data.orders.filter((o) => o.status === 'pending').length;
  const pendingResCount = data.reservations.filter((r) => r.status === 'pending').length;

  function selectSection(next: AdminSection) {
    setSection(next);
    setSidebarOpen(false);
  }

  function handleQuickSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = quickJump.trim().toLowerCase();
    if (!q) return;
    if (q.includes('ped')) setSection('pedidos');
    else if (q.includes('res') || q.includes('cit') || q.includes('cal')) setSection('reservas');
    else if (q.includes('prod')) setSection('productos');
    else if (q.includes('cat')) setSection('categorias');
    else if (q.includes('inv') || q.includes('stock')) setSection('inventario');
    else if (q.includes('pro') || q.includes('equip')) setSection('profesionales');
    else if (q.includes('serv')) setSection('servicios');
    else if (q.includes('gal')) setSection('galeria');
    else if (q.includes('conf') || q.includes('what')) setSection('configuracion');
  }

  return (
    <div className="min-h-screen bg-[#F5F6FA] text-[#232D42] flex">
      {/* Desktop Hope UI White Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#EEEEEE] z-40">
        <div className="relative h-16 px-5 border-b border-[#EEEEEE] flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <svg className="w-7 h-7 text-[#3A57E8] shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="28" height="28" rx="8" fill="#3A57E8" fillOpacity="0.12" />
              <path d="M10 10L22 22M22 10L10 22" stroke="#3A57E8" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="16" cy="16" r="3" fill="#08B1BA" />
            </svg>
            <span className="text-lg font-bold text-[#232D42] truncate">{data.settings.name}</span>
          </div>

          <button
            type="button"
            onClick={onExitToPortal}
            title="Volver al portal público"
            aria-label="Volver al portal público"
            className="w-7 h-7 rounded-full bg-[#3A57E8] text-white flex items-center justify-center shadow-md -mr-8 hover:bg-[#2E46BA] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto" aria-label="Menú de administración">
          {NAV_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-1">
              <p className="px-3 text-xs font-semibold text-[#ADB5BD]">{grp.group}</p>
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                const count =
                  item.id === 'pedidos' ? pendingOrdersCount : item.id === 'reservas' ? pendingResCount : 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-md transition-colors ${
                      active
                        ? 'bg-[#3A57E8] text-white shadow-[0_4px_12px_rgba(58,87,232,0.28)]'
                        : 'text-[#8A92A6] hover:bg-[#3A57E8]/10 hover:text-[#3A57E8]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {count > 0 && (
                      <span
                        className={`text-xs tabular-nums font-bold px-1.5 py-0.5 rounded ${
                          active ? 'bg-white/20 text-white' : 'bg-[#EEF2FF] text-[#3A57E8]'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-[#EEEEEE] space-y-1">
          <button
            type="button"
            onClick={onExitToPortal}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#8A92A6] hover:text-[#3A57E8] hover:bg-[#F5F6FA] rounded-md"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Ver portal cliente</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#C03221] hover:bg-[#FEF2F2] rounded-md"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-[#232D42]/40" onClick={() => setSidebarOpen(false)}>
          <aside
            className="w-64 bg-white h-full border-r border-[#EEEEEE] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-4 border-b border-[#EEEEEE] flex items-center justify-between">
              <span className="text-lg font-bold text-[#232D42]">{data.settings.name}</span>
              <button type="button" onClick={() => setSidebarOpen(false)} className="p-1.5 text-[#8A92A6]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
              {NAV_GROUPS.map((grp) => (
                <div key={grp.group} className="space-y-1">
                  <p className="px-3 text-xs font-semibold text-[#ADB5BD]">{grp.group}</p>
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectSection(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-md ${
                          active ? 'bg-[#3A57E8] text-white' : 'text-[#8A92A6]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
            <div className="p-3 border-t border-[#EEEEEE] space-y-1">
              <button
                type="button"
                onClick={onExitToPortal}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#8A92A6]"
              >
                <ExternalLink className="w-4 h-4" /> Ver portal cliente
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#C03221]"
              >
                <LogOut className="w-4 h-4" /> Cerrar sesión
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Navbar matching Hope UI */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#EEEEEE] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded border border-[#EEEEEE] text-[#232D42]"
              aria-label="Abrir menú administrativo"
            >
              <Menu className="w-4 h-4" />
            </button>
            <form onSubmit={handleQuickSearch} className="relative w-full">
              <Search className="w-4 h-4 text-[#8A92A6] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickJump}
                onChange={(e) => setQuickJump(e.target.value)}
                placeholder="Ir a módulo (pedidos, reservas, inventario...)"
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-[#EEEEEE] rounded-md text-[#232D42] placeholder:text-[#ADB5BD] focus:outline-none focus:border-[#3A57E8]"
              />
            </form>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={onExitToPortal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#3A57E8] text-white rounded-md hover:bg-[#2E46BA] transition-colors whitespace-nowrap"
            >
              <span>Portal Cliente</span>
            </button>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#3A57E8]/15 text-[#3A57E8] font-bold text-xs flex items-center justify-center shrink-0">
                AD
              </div>
              <div className="hidden md:block leading-tight">
                <p className="text-sm font-semibold text-[#232D42]">Administrador</p>
                <p className="text-[11px] text-[#8A92A6] truncate max-w-[160px]">{adminEmail}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 max-w-7xl w-full mx-auto">
          {section === 'dashboard' && (
            <AdminDashboard data={data} onNavigate={(sec) => setSection(sec as AdminSection)} />
          )}
          {section === 'pedidos' && <AdminOrders data={data} onRefresh={onRefresh} />}
          {section === 'reservas' && <AdminReservations data={data} onRefresh={onRefresh} />}
          {section === 'productos' && <AdminProducts data={data} onRefresh={onRefresh} />}
          {section === 'categorias' && <AdminCategories data={data} onRefresh={onRefresh} />}
          {section === 'inventario' && <AdminInventory data={data} onRefresh={onRefresh} />}
          {section === 'profesionales' && <AdminProfessionals data={data} onRefresh={onRefresh} />}
          {section === 'servicios' && <AdminServices data={data} onRefresh={onRefresh} />}
          {section === 'galeria' && <AdminGallery data={data} onRefresh={onRefresh} />}
          {section === 'configuracion' && <AdminSettings data={data} onRefresh={onRefresh} />}
        </main>
      </div>
    </div>
  );
}
