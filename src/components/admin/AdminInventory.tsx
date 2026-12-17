import { useState } from 'react';
import { AlertTriangle, ArrowDownCircle, ArrowUpCircle, XCircle } from 'lucide-react';
import { api } from '../../lib/api.ts';
import type { AdminSalonState, MovementType } from '../../types/salon.ts';

interface AdminInventoryProps {
  data: AdminSalonState;
  onRefresh: () => void;
}

export function AdminInventory({ data, onRefresh }: AdminInventoryProps) {
  const { products, inventoryMovements } = data;
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [type, setType] = useState<MovementType>('in');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const outOfStock = products.filter((p) => p.stock === 0);
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= p.minStock);

  async function handleMovement(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.addInventoryMovement({
        productId,
        type,
        quantity: Number(quantity),
        reason: reason || (type === 'in' ? 'Reposición manual' : 'Salida / Consumo interno'),
      });
      setQuantity('1');
      setReason('');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el movimiento.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#232D42]">Gestión de Inventario</h1>
        <p className="text-sm text-[#8A92A6] mt-0.5">
          Control de existencias, alertas de stock mínimo, entradas/salidas manuales y salidas automáticas por pedidos confirmados.
        </p>
      </div>

      {(outOfStock.length > 0 || lowStock.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {outOfStock.map((p) => (
            <div key={p.id} className="flex items-center justify-between p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#991B1B]">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{p.name}</span>
              </div>
              <span className="text-xs font-bold text-[#991B1B] tabular-nums">Agotado (0 u.)</span>
            </div>
          ))}
          {lowStock.map((p) => (
            <div key={p.id} className="flex items-center justify-between p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#92400E]">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{p.name}</span>
              </div>
              <span className="text-xs font-bold text-[#92400E] tabular-nums">
                Stock mínimo: {p.stock} u. (mín {p.minStock})
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleMovement} className="lg:col-span-4 hope-card p-5 space-y-4">
          <h2 className="font-bold text-[#232D42]">Registrar Entrada o Salida</h2>
          {error && <div className="p-3 bg-[#FEE2E2] text-[#991B1B] text-xs rounded">{error}</div>}

          <div>
            <label className="block text-xs font-semibold mb-1">Producto</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Actual: {p.stock})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Tipo</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as MovementType)}
                className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
              >
                <option value="in">Entrada (+)</option>
                <option value="out">Salida (-)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Cantidad</label>
              <input
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Motivo / Referencia</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej. Compra a proveedor, uso en cabina..."
              className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !productId}
            className="w-full py-2.5 bg-[#3A57E8] text-white text-xs font-semibold rounded-md hover:bg-[#2E46BA] disabled:opacity-50"
          >
            {submitting ? 'Registrando...' : 'Aplicar movimiento'}
          </button>
        </form>

        <div className="lg:col-span-8 space-y-6">
          <div className="hope-card overflow-hidden">
            <div className="px-4 py-3 border-b border-[#EEEEEE] bg-[#F5F6FA]">
              <h2 className="text-sm font-bold text-[#232D42]">Existencias Actuales</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#EEEEEE] text-xs text-[#8A92A6]">
                    <th className="py-2.5 px-4">SKU</th>
                    <th className="py-2.5 px-4">Producto</th>
                    <th className="py-2.5 px-4 text-right">Stock</th>
                    <th className="py-2.5 px-4 text-right">Mínimo</th>
                    <th className="py-2.5 px-4">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEEEE]">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-4 font-mono text-xs text-[#8A92A6]">{p.sku}</td>
                      <td className="py-2.5 px-4 font-semibold text-[#232D42]">{p.name}</td>
                      <td className="py-2.5 px-4 text-right font-bold tabular-nums">{p.stock}</td>
                      <td className="py-2.5 px-4 text-right text-[#8A92A6] tabular-nums">{p.minStock}</td>
                      <td className="py-2.5 px-4 text-xs font-semibold">
                        {p.stock === 0 ? (
                          <span className="text-[#C03221]">Agotado</span>
                        ) : p.stock <= p.minStock ? (
                          <span className="text-[#F16A1B]">Stock bajo</span>
                        ) : (
                          <span className="text-[#1AA053]">Óptimo</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="hope-card overflow-hidden">
            <div className="px-4 py-3 border-b border-[#EEEEEE] bg-[#F5F6FA]">
              <h2 className="text-sm font-bold text-[#232D42]">Historial de Movimientos</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#EEEEEE] text-xs text-[#8A92A6]">
                    <th className="py-2.5 px-4">Fecha</th>
                    <th className="py-2.5 px-4">Producto</th>
                    <th className="py-2.5 px-4">Movimiento</th>
                    <th className="py-2.5 px-4 text-right">Stock</th>
                    <th className="py-2.5 px-4">Motivo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEEEE]">
                  {inventoryMovements.slice(0, 20).map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 px-4 text-xs text-[#8A92A6] tabular-nums whitespace-nowrap">
                        {m.createdAt.slice(0, 10)}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-[#232D42]">{m.productName}</td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {m.type === 'in' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1AA053] tabular-nums">
                            <ArrowUpCircle className="w-3.5 h-3.5" /> +{m.quantity}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C03221] tabular-nums">
                            <ArrowDownCircle className="w-3.5 h-3.5" /> -{m.quantity}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right text-xs tabular-nums text-[#8A92A6]">
                        {m.previousStock} → <strong className="text-[#232D42]">{m.newStock}</strong>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#232D42]">
                        {m.reason} {m.referenceCode ? `(${m.referenceCode})` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
