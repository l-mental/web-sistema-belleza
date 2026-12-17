import type { BusinessSettings, DayKey, Order, Reservation } from '../types/salon.ts';

export const DAY_LABELS: Record<DayKey, string> = {
  mon: 'Lunes',
  tue: 'Martes',
  wed: 'Miércoles',
  thu: 'Jueves',
  fri: 'Viernes',
  sat: 'Sábado',
  sun: 'Domingo',
};

export const DAY_ORDER: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export function formatCurrency(amount: number, symbol = 'S/'): string {
  return `${symbol} ${amount.toFixed(2)}`;
}

export function buildOrderWhatsAppMessage(order: Order, settings: BusinessSettings): string {
  const lines = [
    `*SOLICITUD DE PEDIDO — ${settings.name}*`,
    `Código: ${order.code}`,
    `Cliente: ${order.customerName}`,
    `Teléfono: ${order.customerPhone}`,
  ];
  if (order.deliveryNotes) {
    lines.push(`Notas / Entrega: ${order.deliveryNotes}`);
  }
  lines.push('', '*Detalle de productos:*');
  for (const item of order.items) {
    lines.push(`• ${item.quantity}x ${item.productName} (${formatCurrency(item.subtotal, settings.currencySymbol)})`);
  }
  lines.push('', `*Total estimado: ${formatCurrency(order.total, settings.currencySymbol)}*`);
  lines.push('Quedo atento(a) a la confirmación de disponibilidad y coordinación.');
  return lines.join('\n');
}

export function buildReservationWhatsAppMessage(res: Reservation, settings: BusinessSettings): string {
  const lines = [
    `*SOLICITUD DE RESERVA — ${settings.name}*`,
    `Código: ${res.code}`,
    `Servicio: ${res.serviceName} (${res.durationMinutes} min · ${formatCurrency(res.servicePrice, settings.currencySymbol)})`,
    `Profesional: ${res.professionalName}`,
    `Fecha: ${res.date}`,
    `Horario: ${res.time} - ${res.endTime}`,
    `Cliente: ${res.customerName}`,
    `Teléfono: ${res.customerPhone}`,
  ];
  if (res.notes) {
    lines.push(`Notas: ${res.notes}`);
  }
  lines.push('', 'Agradezco su confirmación manual para agendar esta cita.');
  return lines.join('\n');
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const clean = phoneDigits.replace(/\D/g, '');
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}
