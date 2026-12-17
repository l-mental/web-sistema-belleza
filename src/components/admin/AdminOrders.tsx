import { useMemo, useState } from 'react';
import { Check, Edit3, Eye, Search, X, XCircle } from 'lucide-react';
import { api } from '../../lib/api.ts';
import { formatCurrency } from '../../lib/whatsapp.ts';
import type { AdminSalonState, Order, OrderStatus } from '../../types/salon.ts';

interface AdminOrdersProps {
  data: AdminSalonState;
  onRefresh: () => void;
}

function StatusLabel({ status }: { status: OrderStatus }) {
  if (status === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1AA053]">
        <Check className="w-3.5 h-3.5" /> Confirmado
      </span>
    );
  }
  if (status === 'cancelled') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C03221]">
        <XCircle className="w-3.5 h-3.5" /> Cancelado
      </span>
    );
  }
  return <span className="text-xs font-semibold text-[#F16A1B]">Pendiente</span>;
}

export function AdminOrders({ data, onRefresh }: AdminOrdersProps) {
  const { orders, settings } = data;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const statusOk = statusFilter === 'all' || o.status === statusFilter;
      const dateOk = !dateFilter || o.createdAt.slice(0, 10) === dateFilter;
      const textOk =
        !q ||
        o.code.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q);
      return statusOk && dateOk && textOk;
    });
  }, [orders, search, statusFilter, dateFilter]);

  async function handleStatusChange(order: Order, nextStatus: OrderStatus) {
    setError(null);
    setBusyId(order.id);
    try {
      await api.updateOrder(order.id, { status: nextStatus });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el estado del pedido.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingOrder) return;
    setError(null);
    setBusyId(editingOrder.id);
    try {
      await api.updateOrder(editingOrder.id, {
        customerName: editingOrder.customerName,
        customerPhone: editingOrder.customerPhone,
        customerEmail: editingOrder.customerEmail,
        deliveryNotes: editingOrder.deliveryNotes,
        items: editingOrder.items.map((it) => ({
          ...it,
          subtotal: Number((it.unitPrice * it.quantity).toFixed(2)),
        })),
      });
      setEditingOrder(null);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar cambios.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#232D42]">Gestión de Pedidos</h1>
        <p className="text-sm text-[#8A92A6] mt-0.5">
          Al confirmar un pedido manualmente se descuenta automáticamente el inventario de productos.
        </p>
      </div>

      {error && (
        <div className="p-3.5 bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-sm rounded-md">{error}</div>
      )}

      <div className="hope-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#8A92A6] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código (PED-...) o cliente..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F5F6FA] border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-[#F5F6FA] border border-[#EEEEEE] rounded-md tabular-nums focus:outline-none focus:border-[#3A57E8]"
        />
        <div className="flex items-center gap-1 p-1 bg-[#F5F6FA] rounded-md">
          {(
            [
              ['all', 'Todos'],
              ['pending', 'Pendientes'],
              ['confirmed', 'Confirmados'],
              ['cancelled', 'Cancelados'],
            ] as ['all' | OrderStatus, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                statusFilter === key ? 'bg-[#3A57E8] text-white shadow-sm' : 'text-[#8A92A6] hover:text-[#232D42]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="hope-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EEEEEE] bg-[#F5F6FA] text-xs font-semibold text-[#8A92A6]">
                <th className="py-3 px-4">Código</th>
                <th className="py-3 px-4">Fecha</th>
                <th className="py-3 px-4">Cliente</th>
                <th className="py-3 px-4">Productos</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEEEEE] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#8A92A6]">
                    No hay pedidos que coincidan con el filtro aplicado.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-[#F5F6FA]/70">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#3A57E8] whitespace-nowrap">
                      {order.code}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#8A92A6] tabular-nums whitespace-nowrap">
                      {order.createdAt.slice(0, 10)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#232D42]">{order.customerName}</p>
                      <p className="text-xs text-[#8A92A6] tabular-nums">{order.customerPhone}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#232D42] max-w-xs truncate">
                      {order.items.map((it) => `${it.quantity}x ${it.productName}`).join(', ')}
                    </td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums whitespace-nowrap text-[#232D42]">
                      {formatCurrency(order.total, settings.currencySymbol)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusLabel status={order.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          title="Ver detalle"
                          className="p-1.5 rounded border border-[#EEEEEE] text-[#8A92A6] hover:text-[#3A57E8] hover:bg-[#EEF2FF]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {order.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => setEditingOrder({ ...order, items: order.items.map((i) => ({ ...i })) })}
                            title="Modificar pedido"
                            className="p-1.5 rounded border border-[#EEEEEE] text-[#8A92A6] hover:text-[#3A57E8] hover:bg-[#EEF2FF]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {order.status !== 'confirmed' && (
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => handleStatusChange(order, 'confirmed')}
                            className="px-2.5 py-1 text-xs font-semibold bg-[#1AA053] text-white rounded hover:bg-[#158043] disabled:opacity-50"
                          >
                            Confirmar
                          </button>
                        )}
                        {order.status !== 'cancelled' && (
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => handleStatusChange(order, 'cancelled')}
                            className="px-2.5 py-1 text-xs font-semibold border border-[#FCA5A5] text-[#C03221] rounded hover:bg-[#FEF2F2] disabled:opacity-50"
                          >
                            Cancelar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-[#232D42]/45 flex items-center justify-center p-4" onClick={() => setSelectedOrder(null)}>
          <div className="hope-card max-w-lg w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
              <div>
                <p className="font-mono text-xs text-[#3A57E8] font-semibold">{selectedOrder.code}</p>
                <h2 className="text-xl font-bold text-[#232D42]">Detalle de Pedido</h2>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)} className="p-1.5 text-[#8A92A6] hover:text-[#232D42]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-[#8A92A6]">Cliente</p>
                <p className="font-semibold text-[#232D42]">{selectedOrder.customerName}</p>
              </div>
              <div>
                <p className="text-xs text-[#8A92A6]">Teléfono</p>
                <p className="font-semibold text-[#232D42] tabular-nums">{selectedOrder.customerPhone}</p>
              </div>
              {selectedOrder.customerEmail && (
                <div>
                  <p className="text-xs text-[#8A92A6]">Correo</p>
                  <p className="text-[#232D42]">{selectedOrder.customerEmail}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-[#8A92A6]">Estado</p>
                <StatusLabel status={selectedOrder.status} />
              </div>
            </div>
            {selectedOrder.deliveryNotes && (
              <div className="text-sm bg-[#F5F6FA] border border-[#EEEEEE] p-3 rounded">
                <p className="text-xs text-[#8A92A6]">Notas de entrega</p>
                <p className="text-[#232D42] mt-0.5">{selectedOrder.deliveryNotes}</p>
              </div>
            )}
            <div className="border-t border-[#EEEEEE] pt-3 space-y-2 text-sm">
              {selectedOrder.items.map((it) => (
                <div key={it.productId} className="flex justify-between">
                  <span>
                    {it.quantity}x {it.productName} ({formatCurrency(it.unitPrice, settings.currencySymbol)})
                  </span>
                  <span className="font-semibold tabular-nums">{formatCurrency(it.subtotal, settings.currencySymbol)}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold border-t border-[#EEEEEE] pt-2 text-[#3A57E8]">
                <span>Total</span>
                <span className="tabular-nums">{formatCurrency(selectedOrder.total, settings.currencySymbol)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-[#232D42]/45 flex items-center justify-center p-4" onClick={() => setEditingOrder(null)}>
          <form
            onSubmit={handleSaveEdit}
            className="hope-card max-w-lg w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
              <h2 className="text-xl font-bold text-[#232D42]">Modificar Pedido {editingOrder.code}</h2>
              <button type="button" onClick={() => setEditingOrder(null)} className="p-1.5 text-[#8A92A6]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Nombre cliente</label>
                <input
                  type="text"
                  required
                  value={editingOrder.customerName}
                  onChange={(e) => setEditingOrder({ ...editingOrder, customerName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Teléfono</label>
                <input
                  type="text"
                  required
                  value={editingOrder.customerPhone}
                  onChange={(e) => setEditingOrder({ ...editingOrder, customerPhone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Notas de entrega</label>
              <input
                type="text"
                value={editingOrder.deliveryNotes || ''}
                onChange={(e) => setEditingOrder({ ...editingOrder, deliveryNotes: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
              />
            </div>
            <div className="space-y-2 border-t border-[#EEEEEE] pt-3">
              <p className="text-xs font-semibold text-[#232D42]">Cantidades de productos</p>
              {editingOrder.items.map((item, idx) => (
                <div key={item.productId} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate flex-1">{item.productName}</span>
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => {
                      const q = Math.max(1, Number(e.target.value) || 1);
                      const nextItems = [...editingOrder.items];
                      nextItems[idx] = { ...item, quantity: q, subtotal: item.unitPrice * q };
                      setEditingOrder({ ...editingOrder, items: nextItems });
                    }}
                    className="w-20 px-2 py-1 text-sm border border-[#EEEEEE] rounded tabular-nums text-right"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEEEEE]">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 text-sm border border-[#EEEEEE] rounded-md text-[#8A92A6]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busyId === editingOrder.id}
                className="px-4 py-2 text-sm font-semibold bg-[#3A57E8] text-white rounded-md"
              >
                Guardar cambios
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
