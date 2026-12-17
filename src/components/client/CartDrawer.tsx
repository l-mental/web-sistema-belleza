import { useState } from 'react';
import { Check, Copy, ExternalLink, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api.ts';
import { buildOrderWhatsAppMessage, buildWhatsAppUrl, formatCurrency } from '../../lib/whatsapp.ts';
import type { BusinessSettings, Order, Product } from '../../types/salon.ts';
import { SalonImage } from '../SalonImage.tsx';

export interface CartLine {
  product: Product;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartLine[];
  settings: BusinessSettings;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onOrderCreated: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  settings,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const total = items.reduce((sum, line) => sum + line.product.price * line.quantity, 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const order = await api.createOrder({
        customerName,
        customerPhone,
        customerEmail: customerEmail || undefined,
        deliveryNotes: deliveryNotes || undefined,
        items: items.map((line) => ({
          productId: line.product.id,
          quantity: line.quantity,
        })),
      });
      setCreatedOrder(order);
      onClearCart();
      onOrderCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el pedido.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopyMessage(order: Order) {
    const msg = buildOrderWhatsAppMessage(order, settings);
    navigator.clipboard?.writeText(msg).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleResetAndClose() {
    setCreatedOrder(null);
    setError(null);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setDeliveryNotes('');
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#232D42]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Bolsa de compra"
    >
      <div className="relative w-full max-w-md bg-[#F5F6FA] h-full flex flex-col border-l border-[#EEEEEE] shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EEEEEE] bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-[#3A57E8]/10 text-[#3A57E8] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-semibold text-[#232D42]">
              {createdOrder ? 'Solicitud Generada' : 'Bolsa de Compra'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Cerrar bolsa"
            className="p-2 rounded-md text-[#8A92A6] hover:text-[#232D42] hover:bg-[#F5F6FA] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {createdOrder ? (
            <div className="space-y-5">
              <div className="hope-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#8A92A6]">Código de pedido</span>
                  <span className="font-mono text-sm font-semibold text-[#3A57E8] bg-[#EEF2FF] px-2.5 py-1 rounded">
                    {createdOrder.code}
                  </span>
                </div>
                <p className="text-sm text-[#232D42]">
                  Tu solicitud fue registrada como <strong>Pendiente de confirmación</strong>. Envía el resumen por WhatsApp para coordinar entrega y pago directo.
                </p>
                <div className="border-t border-[#EEEEEE] pt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#8A92A6]">
                    <span>Cliente</span>
                    <span className="text-[#232D42] font-medium">{createdOrder.customerName}</span>
                  </div>
                  <div className="flex justify-between text-[#8A92A6]">
                    <span>Teléfono</span>
                    <span className="text-[#232D42] tabular-nums">{createdOrder.customerPhone}</span>
                  </div>
                  {createdOrder.items.map((item) => (
                    <div key={item.productId} className="flex justify-between text-[#232D42] pt-1">
                      <span>
                        {item.quantity}x {item.productName}
                      </span>
                      <span className="tabular-nums font-medium">{formatCurrency(item.subtotal, settings.currencySymbol)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-semibold text-[#232D42] border-t border-[#EEEEEE] pt-2 mt-2">
                    <span>Total estimado</span>
                    <span className="tabular-nums text-[#3A57E8]">{formatCurrency(createdOrder.total, settings.currencySymbol)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <a
                  href={buildWhatsAppUrl(settings.whatsapp, buildOrderWhatsAppMessage(createdOrder, settings))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#3A57E8] text-white text-sm font-medium rounded-md hover:bg-[#2E46BA] transition-colors shadow-sm"
                >
                  <span>Enviar pedido por WhatsApp</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyMessage(createdOrder)}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white border border-[#EEEEEE] text-[#232D42] text-sm font-medium rounded-md hover:bg-[#F5F6FA] transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-[#1AA053]" /> : <Copy className="w-4 h-4 text-[#8A92A6]" />}
                  <span>{copied ? 'Resumen copiado' : 'Copiar resumen de pedido'}</span>
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-12 h-12 rounded-full bg-[#EEF2FF] text-[#3A57E8] flex items-center justify-center mb-3">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="text-lg font-semibold text-[#232D42]">Tu bolsa está vacía</p>
              <p className="text-sm text-[#8A92A6] mt-1 max-w-[26ch]">
                Agrega productos de nuestra tienda para generar tu solicitud de pedido por WhatsApp.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="hope-card divide-y divide-[#EEEEEE] px-4">
                {items.map(({ product, quantity }) => (
                  <div key={product.id} className="py-4 flex gap-3.5 items-start">
                    <div className="w-16 h-16 shrink-0 rounded-md overflow-hidden border border-[#EEEEEE]">
                      <SalonImage src={product.imageUrl} alt={product.name} aspectClass="aspect-square" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#232D42] truncate">{product.name}</p>
                      <p className="text-xs text-[#8A92A6] tabular-nums mt-0.5">
                        {formatCurrency(product.price, settings.currencySymbol)} c/u · Disp: {product.stock}
                      </p>
                      <div className="flex items-center justify-between mt-2.5">
                        <div className="inline-flex items-center border border-[#EEEEEE] bg-[#F5F6FA] rounded-md">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, quantity - 1)}
                            aria-label={`Disminuir cantidad de ${product.name}`}
                            className="p-1.5 text-[#8A92A6] hover:text-[#232D42]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold tabular-nums text-[#232D42]">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, Math.min(product.stock, quantity + 1))}
                            disabled={quantity >= product.stock}
                            aria-label={`Aumentar cantidad de ${product.name}`}
                            className="p-1.5 text-[#8A92A6] hover:text-[#232D42] disabled:opacity-40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold tabular-nums text-[#232D42]">
                            {formatCurrency(product.price * quantity, settings.currencySymbol)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(product.id)}
                            aria-label={`Eliminar ${product.name}`}
                            className="text-[#8A92A6] hover:text-[#C03221] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <form id="order-checkout-form" onSubmit={handleSubmit} className="hope-card p-5 space-y-3.5">
                <h3 className="text-sm font-semibold text-[#232D42]">Datos para la solicitud</h3>
                <p className="text-xs text-[#8A92A6]">
                  No realizamos cobros en línea. Confirmaremos existencias y coordinaremos la entrega vía WhatsApp.
                </p>

                {error && (
                  <div className="p-3 bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs rounded-md">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#232D42] mb-1">Nombre completo *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ej. Valeria Gómez"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232D42] mb-1">Teléfono / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Ej. +51 987 654 321"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232D42] mb-1">Correo electrónico (opcional)</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232D42] mb-1">Notas de recojo o entrega</label>
                  <textarea
                    rows={2}
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="Recojo en salón o dirección de envío..."
                    className="w-full px-3 py-2 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
                  />
                </div>
              </form>
            </div>
          )}
        </div>

        {!createdOrder && items.length > 0 && (
          <div className="px-6 py-4 border-t border-[#EEEEEE] bg-white space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#8A92A6]">Total estimado</span>
              <span className="text-lg font-bold tabular-nums text-[#3A57E8]">
                {formatCurrency(total, settings.currencySymbol)}
              </span>
            </div>
            <button
              type="submit"
              form="order-checkout-form"
              disabled={submitting}
              className="w-full py-3 px-5 bg-[#3A57E8] text-white text-sm font-medium rounded-md hover:bg-[#2E46BA] disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Generando solicitud...' : 'Generar solicitud de pedido'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
