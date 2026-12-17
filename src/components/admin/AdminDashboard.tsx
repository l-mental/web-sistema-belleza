import { AlertTriangle, ArrowUpRight, CheckCircle2, Megaphone, XCircle } from 'lucide-react';
import { formatCurrency } from '../../lib/whatsapp.ts';
import type { AdminSalonState } from '../../types/salon.ts';

interface AdminDashboardProps {
  data: AdminSalonState;
  onNavigate: (section: string) => void;
}

function CircularStatRing({ percent, color }: { percent: number; color: string }) {
  const clamped = Math.max(8, Math.min(100, percent));
  const r = 21;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 52 52" aria-hidden="true">
        <circle cx="26" cy="26" r={r} fill="none" stroke="#E9ECEF" strokeWidth="4" />
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <ArrowUpRight className="w-4 h-4 text-[#8A92A6] absolute" />
    </div>
  );
}

export function AdminDashboard({ data, onNavigate }: AdminDashboardProps) {
  const { orders, reservations, products, professionals, settings } = data;

  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const confirmedOrders = orders.filter((o) => o.status === 'confirmed');
  const cancelledOrders = orders.filter((o) => o.status === 'cancelled');

  const pendingReservations = reservations.filter((r) => r.status === 'pending');
  const confirmedReservations = reservations.filter((r) => r.status === 'confirmed');
  const cancelledReservations = reservations.filter((r) => r.status === 'cancelled');

  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
  const outOfStockProducts = products.filter((p) => p.stock === 0);
  const lowStockProducts = products.filter((p) => p.stock > 0 && p.stock <= p.minStock);
  const activePros = professionals.filter((p) => p.status === 'active');

  const confirmedRevenue =
    confirmedOrders.reduce((s, o) => s + o.total, 0) + confirmedReservations.reduce((s, r) => s + r.servicePrice, 0);

  const orderConfirmRatio = orders.length ? Math.round((confirmedOrders.length / orders.length) * 100) : 70;
  const resConfirmRatio = reservations.length ? Math.round((confirmedReservations.length / reservations.length) * 100) : 75;
  const stockHealthRatio = products.length
    ? Math.round(((products.length - outOfStockProducts.length) / products.length) * 100)
    : 85;
  const proActiveRatio = professionals.length ? Math.round((activePros.length / professionals.length) * 100) : 100;

  return (
    <div className="space-y-6">
      {/* Hope UI Sweeping Blue Header Banner */}
      <div className="hope-banner rounded-xl px-6 pt-7 pb-16 sm:px-8 text-white">
        <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-white/10 pointer-events-none" aria-hidden="true" />
        <div className="absolute right-28 -bottom-24 w-64 h-64 rounded-full bg-[#08B1BA]/30 pointer-events-none" aria-hidden="true" />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">¡Hola, Administración!</h1>
            <p className="text-sm text-white/85 mt-1">
              Control sincronizado de pedidos, reservas, inventario y equipo de {settings.name}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('reservas')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/15 hover:bg-white/25 border border-white/25 rounded-md text-xs font-semibold text-white transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <Megaphone className="w-4 h-4" />
            <span>Nueva reserva manual</span>
          </button>
        </div>
      </div>

      {/* 4 Overlapping Circular Progress KPI Cards */}
      <div className="-mt-12 relative z-10 px-1 sm:px-2 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <button
          type="button"
          onClick={() => onNavigate('pedidos')}
          className="hope-card p-5 flex items-center gap-4 text-left hover:border-[#3A57E8] transition-colors"
        >
          <CircularStatRing percent={orderConfirmRatio} color="#3A57E8" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#8A92A6]">Pedidos Totales</p>
            <p className="text-2xl font-bold tabular-nums text-[#232D42]">{orders.length}</p>
            <p className="text-[11px] text-[#8A92A6] tabular-nums mt-0.5">
              {pendingOrders.length} pend. · {confirmedOrders.length} conf. · {cancelledOrders.length} canc.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reservas')}
          className="hope-card p-5 flex items-center gap-4 text-left hover:border-[#08B1BA] transition-colors"
        >
          <CircularStatRing percent={resConfirmRatio} color="#08B1BA" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#8A92A6]">Reservas Totales</p>
            <p className="text-2xl font-bold tabular-nums text-[#232D42]">{reservations.length}</p>
            <p className="text-[11px] text-[#8A92A6] tabular-nums mt-0.5">
              {pendingReservations.length} pend. · {confirmedReservations.length} conf. · {cancelledReservations.length} canc.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('inventario')}
          className="hope-card p-5 flex items-center gap-4 text-left hover:border-[#3A57E8] transition-colors"
        >
          <CircularStatRing percent={stockHealthRatio} color="#3A57E8" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#8A92A6]">Productos & Stock</p>
            <p className="text-2xl font-bold tabular-nums text-[#232D42]">
              {products.length} <span className="text-sm font-normal text-[#8A92A6]">({totalUnits} u.)</span>
            </p>
            <p className="text-[11px] text-[#8A92A6] tabular-nums mt-0.5">
              {lowStockProducts.length} stock mín. · {outOfStockProducts.length} agotados
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profesionales')}
          className="hope-card p-5 flex items-center gap-4 text-left hover:border-[#08B1BA] transition-colors"
        >
          <CircularStatRing percent={proActiveRatio} color="#08B1BA" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#8A92A6]">Profesionales Activos</p>
            <p className="text-2xl font-bold tabular-nums text-[#232D42]">
              {activePros.length} <span className="text-sm font-normal text-[#8A92A6]">/ {professionals.length}</span>
            </p>
            <p className="text-[11px] text-[#8A92A6] tabular-nums mt-0.5">
              {activePros.filter((p) => p.availableForBooking).length} habilitados en agenda
            </p>
          </div>
        </button>
      </div>

      {/* Main 12-Col Hope UI Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols: Dual Spline Chart + Pending Queues */}
        <div className="lg:col-span-8 space-y-6">
          {/* Smooth Dual-Wave Chart Card */}
          <div className="hope-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-2xl font-bold tabular-nums text-[#232D42]">
                  {formatCurrency(confirmedRevenue, settings.currencySymbol)}
                </p>
                <p className="text-xs text-[#8A92A6]">Ingresos confirmados (Servicios + Tienda)</p>
              </div>
              <div className="flex items-center gap-5 text-xs font-medium text-[#8A92A6]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#3A57E8]" /> Reservas
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#08B1BA]" /> Pedidos
                </span>
              </div>
            </div>

            <div className="w-full h-52 pt-2">
              <svg viewBox="0 0 680 180" className="w-full h-full overflow-visible" aria-label="Tendencia semanal de actividad">
                <defs>
                  <linearGradient id="hopeBlueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3A57E8" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#3A57E8" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="hopeTealFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#08B1BA" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#08B1BA" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Horizontal faint grid lines */}
                {[30, 70, 110, 150].map((y) => (
                  <line key={y} x1="25" y1={y} x2="665" y2={y} stroke="#F1F3F5" strokeWidth="1" />
                ))}
                {/* Y axis labels */}
                {[
                  [34, '100'],
                  [74, '75'],
                  [114, '50'],
                  [154, '25'],
                ].map(([y, lbl]) => (
                  <text key={String(lbl)} x="0" y={Number(y)} fontSize="10" fill="#8A92A6">
                    {lbl}
                  </text>
                ))}
                {/* Blue curve + fill */}
                <path
                  d="M35,55 C90,55 110,88 155,88 C205,88 230,45 280,45 C330,45 355,95 410,95 C460,95 490,48 540,48 C590,48 615,72 665,50 L665,160 L35,160 Z"
                  fill="url(#hopeBlueFill)"
                />
                <path
                  d="M35,55 C90,55 110,88 155,88 C205,88 230,45 280,45 C330,45 355,95 410,95 C460,95 490,48 540,48 C590,48 615,72 665,50"
                  fill="none"
                  stroke="#3A57E8"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                {/* Teal curve + fill */}
                <path
                  d="M35,98 C85,98 115,126 160,126 C210,126 235,76 285,76 C335,76 360,128 415,128 C465,128 495,88 545,88 C595,88 615,112 665,92 L665,160 L35,160 Z"
                  fill="url(#hopeTealFill)"
                />
                <path
                  d="M35,98 C85,98 115,126 160,126 C210,126 235,76 285,76 C335,76 360,128 415,128 C465,128 495,88 545,88 C595,88 615,112 665,92"
                  fill="none"
                  stroke="#08B1BA"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                {/* X axis labels */}
                {[
                  [35, 'Lun'],
                  [140, 'Mar'],
                  [245, 'Mié'],
                  [350, 'Jue'],
                  [455, 'Vie'],
                  [560, 'Sáb'],
                  [650, 'Dom'],
                ].map(([x, lbl]) => (
                  <text key={String(lbl)} x={Number(x)} y="176" fontSize="10" fill="#8A92A6">
                    {lbl}
                  </text>
                ))}
              </svg>
            </div>
          </div>

          {/* Pending Queues */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="hope-card p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
                <h2 className="text-base font-bold text-[#232D42]">Reservas Pendientes</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('reservas')}
                  className="text-xs font-semibold text-[#3A57E8] hover:underline"
                >
                  Gestionar
                </button>
              </div>
              {pendingReservations.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#8A92A6] flex flex-col items-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5 text-[#1AA053]" />
                  <span>Sin reservas pendientes.</span>
                </div>
              ) : (
                <div className="divide-y divide-[#EEEEEE]">
                  {pendingReservations.slice(0, 4).map((r) => (
                    <div key={r.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#232D42] truncate">
                          <span className="font-mono text-[#3A57E8] mr-1.5">{r.code}</span>
                          {r.customerName}
                        </p>
                        <p className="text-[#8A92A6] truncate">{r.serviceName}</p>
                      </div>
                      <span className="tabular-nums font-medium text-[#232D42] shrink-0">
                        {r.date} · {r.time}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="hope-card p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
                <h2 className="text-base font-bold text-[#232D42]">Pedidos Pendientes</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('pedidos')}
                  className="text-xs font-semibold text-[#3A57E8] hover:underline"
                >
                  Gestionar
                </button>
              </div>
              {pendingOrders.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#8A92A6] flex flex-col items-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5 text-[#1AA053]" />
                  <span>Sin pedidos pendientes.</span>
                </div>
              ) : (
                <div className="divide-y divide-[#EEEEEE]">
                  {pendingOrders.slice(0, 4).map((o) => (
                    <div key={o.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#232D42] truncate">
                          <span className="font-mono text-[#3A57E8] mr-1.5">{o.code}</span>
                          {o.customerName}
                        </p>
                        <p className="text-[#8A92A6] truncate">
                          {o.items.map((it) => `${it.quantity}x ${it.productName}`).join(', ')}
                        </p>
                      </div>
                      <span className="tabular-nums font-bold text-[#232D42] shrink-0">
                        {formatCurrency(o.total, settings.currencySymbol)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Iconic Hope UI Cobalt-Teal Gradient Card + Stock Alerts */}
        <div className="lg:col-span-4 space-y-6">
          <div className="hope-card p-5 space-y-5">
            <div
              className="rounded-xl p-5 text-white relative overflow-hidden"
              style={{ background: 'linear-gradient(135deg, #2B45C4 0%, #3A57E8 45%, #08B1BA 100%)' }}
            >
              <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-white/15" aria-hidden="true" />
              <div className="absolute right-6 -bottom-12 w-32 h-32 rounded-full bg-[#08B1BA]/50" aria-hidden="true" />
              <div className="relative space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold tracking-wide">CANAL WHATSAPP</p>
                    <p className="text-[11px] text-white/80">Recepción directa de solicitudes</p>
                  </div>
                  <div className="flex -space-x-2" aria-hidden="true">
                    <span className="w-6 h-6 rounded-full bg-white/30" />
                    <span className="w-6 h-6 rounded-full bg-white/50" />
                  </div>
                </div>
                <p className="font-mono text-lg font-semibold tracking-wider tabular-nums">
                  +{settings.whatsapp}
                </p>
                <div className="flex items-center justify-between text-xs pt-1">
                  <div>
                    <p className="text-white/75 text-[10px]">Salón</p>
                    <p className="font-semibold">{settings.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white/75 text-[10px]">Pendientes</p>
                    <p className="font-semibold tabular-nums">
                      {pendingOrders.length + pendingReservations.length} solicitudes
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 bg-[#F5F6FA] rounded-lg">
                <p className="text-xl font-bold tabular-nums text-[#232D42]">{products.length}</p>
                <p className="text-xs text-[#8A92A6]">Productos</p>
              </div>
              <div className="p-3 bg-[#F5F6FA] rounded-lg">
                <p className="text-xl font-bold tabular-nums text-[#232D42]">{totalUnits}</p>
                <p className="text-xs text-[#8A92A6]">Unidades Stock</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigate('pedidos')}
                className="py-2.5 bg-[#3A57E8] text-white text-xs font-semibold rounded-md hover:bg-[#2E46BA] transition-colors"
              >
                VER PEDIDOS
              </button>
              <button
                type="button"
                onClick={() => onNavigate('reservas')}
                className="py-2.5 bg-[#08B1BA] text-white text-xs font-semibold rounded-md hover:bg-[#07969E] transition-colors"
              >
                VER AGENDA
              </button>
            </div>
          </div>

          {/* Inventory Alerts Card */}
          <div className="hope-card p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
              <h2 className="text-base font-bold text-[#232D42] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#F16A1B]" /> Alertas de Stock
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('inventario')}
                className="text-xs font-semibold text-[#3A57E8] hover:underline"
              >
                Inventario
              </button>
            </div>
            {outOfStockProducts.length === 0 && lowStockProducts.length === 0 ? (
              <p className="text-xs text-[#1AA053] py-3">Todos los productos tienen stock saludable.</p>
            ) : (
              <div className="space-y-2">
                {outOfStockProducts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-3 py-2 bg-[#FEF2F2] border border-[#FECACA] rounded text-xs">
                    <span className="font-medium text-[#991B1B] inline-flex items-center gap-1.5 truncate">
                      <XCircle className="w-3.5 h-3.5 shrink-0" /> {p.name}
                    </span>
                    <span className="font-bold text-[#991B1B] tabular-nums shrink-0">0 u.</span>
                  </div>
                ))}
                {lowStockProducts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-3 py-2 bg-[#FFFBEB] border border-[#FDE68A] rounded text-xs">
                    <span className="font-medium text-[#92400E] inline-flex items-center gap-1.5 truncate">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {p.name}
                    </span>
                    <span className="font-bold text-[#92400E] tabular-nums shrink-0">{p.stock} u.</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
