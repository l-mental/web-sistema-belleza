import { useEffect, useState } from 'react';
import { Calendar, Check, Clock, Copy, ExternalLink, UserCheck } from 'lucide-react';
import { api } from '../../lib/api.ts';
import { buildReservationWhatsAppMessage, buildWhatsAppUrl, formatCurrency } from '../../lib/whatsapp.ts';
import type { AvailabilityResponse, BusinessSettings, Professional, Reservation, Service } from '../../types/salon.ts';

interface BookingSectionProps {
  services: Service[];
  professionals: Professional[];
  settings: BusinessSettings;
  preselectedServiceId?: string;
  preselectedProfessionalId?: string;
  onReservationCreated: () => void;
}

function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function BookingSection({
  services,
  professionals,
  settings,
  preselectedServiceId,
  preselectedProfessionalId,
  onReservationCreated,
}: BookingSectionProps) {
  const bookablePros = professionals.filter((p) => p.status === 'active' && p.availableForBooking);

  const [serviceId, setServiceId] = useState<string>(preselectedServiceId || services[0]?.id || '');
  const [professionalId, setProfessionalId] = useState<string>(preselectedProfessionalId || '');
  const [date, setDate] = useState<string>(getTodayDateString());
  const [time, setTime] = useState<string>('');
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedReservation, setConfirmedReservation] = useState<Reservation | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (preselectedServiceId && services.some((s) => s.id === preselectedServiceId)) {
      setServiceId(preselectedServiceId);
      setConfirmedReservation(null);
    }
  }, [preselectedServiceId, services]);

  useEffect(() => {
    if (preselectedProfessionalId && bookablePros.some((p) => p.id === preselectedProfessionalId)) {
      setProfessionalId(preselectedProfessionalId);
      setConfirmedReservation(null);
    }
  }, [preselectedProfessionalId, professionals]);

  const compatiblePros = bookablePros.filter(
    (p) => p.serviceIds.length === 0 || !serviceId || p.serviceIds.includes(serviceId)
  );

  useEffect(() => {
    if (compatiblePros.length === 0) {
      setProfessionalId('');
      return;
    }
    if (!compatiblePros.some((p) => p.id === professionalId)) {
      setProfessionalId(compatiblePros[0].id);
    }
  }, [serviceId, professionals]);

  useEffect(() => {
    if (!serviceId || !professionalId || !date) {
      setAvailability(null);
      return;
    }
    let cancelled = false;
    setLoadingSlots(true);
    setTime('');
    api
      .getAvailability({ professionalId, date, serviceId })
      .then((res) => {
        if (!cancelled) {
          setAvailability(res);
          const firstOpen = res.slots.find((s) => s.available);
          if (firstOpen) {
            setTime(firstOpen.time);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setAvailability(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [serviceId, professionalId, date]);

  const selectedService = services.find((s) => s.id === serviceId);
  const selectedPro = compatiblePros.find((p) => p.id === professionalId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!serviceId || !professionalId || !date || !time) {
      setError('Selecciona servicio, profesional, fecha y horario disponible.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const created = await api.createReservation({
        serviceId,
        professionalId,
        date,
        time,
        customerName,
        customerPhone,
        customerEmail: customerEmail || undefined,
        notes: notes || undefined,
      });
      setConfirmedReservation(created);
      onReservationCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar la solicitud de reserva.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopy(res: Reservation) {
    const msg = buildReservationWhatsAppMessage(res, settings);
    navigator.clipboard?.writeText(msg).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (confirmedReservation) {
    return (
      <div className="max-w-2xl mx-auto hope-card p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#EEEEEE] pb-5">
          <div>
            <p className="text-xs font-semibold text-[#08B1BA] mb-1">Solicitud registrada</p>
            <h2 className="text-2xl font-bold text-[#232D42]">Reserva Pendiente de Confirmación</h2>
          </div>
          <span className="font-mono text-sm font-semibold bg-[#EEF2FF] text-[#3A57E8] px-3 py-1.5 rounded border border-[#3A57E8]/20">
            {confirmedReservation.code}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-[#8A92A6]">Servicio</p>
            <p className="font-semibold text-[#232D42] mt-0.5">{confirmedReservation.serviceName}</p>
            <p className="text-xs text-[#8A92A6] tabular-nums">
              {confirmedReservation.durationMinutes} min ·{' '}
              {formatCurrency(confirmedReservation.servicePrice, settings.currencySymbol)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8A92A6]">Profesional</p>
            <p className="font-semibold text-[#232D42] mt-0.5">{confirmedReservation.professionalName}</p>
          </div>
          <div>
            <p className="text-xs text-[#8A92A6]">Fecha y horario</p>
            <p className="font-semibold text-[#232D42] tabular-nums mt-0.5">
              {confirmedReservation.date} · {confirmedReservation.time} - {confirmedReservation.endTime}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8A92A6]">Contacto del cliente</p>
            <p className="font-semibold text-[#232D42] mt-0.5">{confirmedReservation.customerName}</p>
            <p className="text-xs text-[#8A92A6] tabular-nums">{confirmedReservation.customerPhone}</p>
          </div>
        </div>

        <div className="bg-[#F5F6FA] border border-[#EEEEEE] rounded-md p-4 text-sm text-[#232D42]">
          Nuestro equipo confirmará manualmente tu cita tras recibir la solicitud por WhatsApp. Conserva tu código{' '}
          <span className="font-mono font-semibold text-[#3A57E8]">{confirmedReservation.code}</span>.
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <a
            href={buildWhatsAppUrl(
              settings.whatsapp,
              buildReservationWhatsAppMessage(confirmedReservation, settings)
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#3A57E8] text-white text-sm font-medium rounded-md hover:bg-[#2E46BA] transition-colors"
          >
            <span>Enviar solicitud por WhatsApp</span>
            <ExternalLink className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={() => handleCopy(confirmedReservation)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-white border border-[#EEEEEE] text-[#232D42] text-sm font-medium rounded-md hover:bg-[#F5F6FA] transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-[#1AA053]" /> : <Copy className="w-4 h-4 text-[#8A92A6]" />}
            <span>{copied ? 'Copiado' : 'Copiar mensaje'}</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmedReservation(null)}
            className="inline-flex items-center justify-center px-4 py-3 text-sm font-medium text-[#8A92A6] hover:text-[#232D42]"
          >
            Nueva reserva
          </button>
        </div>
      </div>
    );
  }

  const availableSlots = availability?.slots.filter((s) => s.available) || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={handleSubmit} className="lg:col-span-8 hope-card p-6 sm:p-8 space-y-6">
        <div className="border-b border-[#EEEEEE] pb-4">
          <h2 className="text-2xl font-bold text-[#232D42]">Solicitar una Cita</h2>
          <p className="text-sm text-[#8A92A6] mt-1">
            Selecciona tu tratamiento, especialista y bloque horario disponible en tiempo real.
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-sm rounded-md">{error}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#232D42] mb-1.5">1. Servicio deseado *</label>
            <select
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
              required
            >
              {services.map((srv) => (
                <option key={srv.id} value={srv.id}>
                  {srv.name} ({srv.durationMinutes} min · {formatCurrency(srv.price, settings.currencySymbol)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#232D42] mb-1.5">2. Profesional habilitado *</label>
            <select
              value={professionalId}
              onChange={(e) => setProfessionalId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
              required
            >
              {compatiblePros.length === 0 ? (
                <option value="">Sin profesionales disponibles para este servicio</option>
              ) : (
                compatiblePros.map((pro) => (
                  <option key={pro.id} value={pro.id}>
                    {pro.name} — {pro.role}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#232D42] mb-1.5">3. Fecha de atención *</label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-[#8A92A6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  min={getTodayDateString()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8] tabular-nums"
                  required
                />
              </div>
            </div>
            <div className="flex items-end">
              <p className="text-xs text-[#8A92A6] pb-2">
                {loadingSlots
                  ? 'Consultando disponibilidad...'
                  : availability?.closedReason
                  ? availability.closedReason
                  : `${availableSlots.length} horarios disponibles para ${date}`}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#232D42] mb-2">4. Horarios disponibles *</label>
            {loadingSlots ? (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-10 bg-[#F5F6FA] rounded animate-pulse" />
                ))}
              </div>
            ) : availableSlots.length === 0 ? (
              <div className="p-4 bg-[#F5F6FA] border border-[#EEEEEE] rounded-md text-sm text-[#8A92A6]">
                {availability?.closedReason || 'No hay horarios libres para esta fecha. Prueba seleccionando otro día o profesional.'}
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {availability?.slots.map((slot) => {
                  const isSelected = time === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setTime(slot.time)}
                      title={slot.reason || 'Disponible'}
                      className={`py-2 px-2 text-xs font-medium tabular-nums rounded-md border transition-colors ${
                        !slot.available
                          ? 'bg-[#F5F6FA] border-[#EEEEEE] text-[#C4C9D4] line-through cursor-not-allowed'
                          : isSelected
                          ? 'bg-[#3A57E8] border-[#3A57E8] text-white shadow-sm'
                          : 'bg-white border-[#EEEEEE] text-[#232D42] hover:border-[#3A57E8]'
                      }`}
                    >
                      {slot.time}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4 pt-2 border-t border-[#EEEEEE]">
          <h3 className="text-sm font-semibold text-[#232D42]">5. Tus datos de contacto</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#232D42] mb-1">Nombre completo *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ej. Carolina Vega"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#232D42] mb-1">Teléfono / WhatsApp *</label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Ej. +51 988 120 340"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#232D42] mb-1">Correo electrónico (opcional)</label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#232D42] mb-1">Notas o preferencias</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Alergias, diagnóstico previo, etc."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || !time || !professionalId}
          className="w-full sm:w-auto px-8 py-3 bg-[#3A57E8] text-white text-sm font-medium rounded-md hover:bg-[#2E46BA] disabled:opacity-50 transition-colors"
        >
          {submitting ? 'Registrando solicitud...' : 'Generar solicitud de reserva'}
        </button>
      </form>

      <aside className="lg:col-span-4 hope-card p-6 space-y-5">
        <div className="rounded-lg p-5 text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #21409A 0%, #3A57E8 55%, #08B1BA 100%)' }}>
          <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/15" aria-hidden="true" />
          <div className="absolute right-6 -bottom-10 w-24 h-24 rounded-full bg-[#08B1BA]/40" aria-hidden="true" />
          <p className="text-xs text-white/80">Resumen de tu Cita</p>
          <p className="text-xl font-bold mt-1">{selectedService?.name || 'Selecciona un servicio'}</p>
          {selectedService && (
            <p className="text-2xl font-bold tabular-nums mt-3">
              {formatCurrency(selectedService.price, settings.currencySymbol)}
            </p>
          )}
        </div>

        {selectedService ? (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between text-xs text-[#8A92A6]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#3A57E8]" /> Duración estimada
              </span>
              <span className="font-semibold text-[#232D42] tabular-nums">{selectedService.durationMinutes} min</span>
            </div>

            {selectedPro && (
              <div className="pt-3 border-t border-[#EEEEEE]">
                <p className="text-xs text-[#8A92A6]">Especialista asignado</p>
                <p className="font-semibold text-[#232D42] mt-0.5 inline-flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#08B1BA]" />
                  {selectedPro.name}
                </p>
                <p className="text-xs text-[#8A92A6]">{selectedPro.role}</p>
              </div>
            )}

            <div className="pt-3 border-t border-[#EEEEEE]">
              <p className="text-xs text-[#8A92A6]">Fecha y bloque</p>
              <p className="font-semibold text-[#232D42] tabular-nums mt-0.5">
                {date} {time ? `· ${time} hrs` : '· Selecciona horario'}
              </p>
            </div>

            <div className="pt-3 border-t border-[#EEEEEE] text-xs text-[#8A92A6] leading-relaxed">
              Las reservas se generan con código identificador único y quedan sujetas a confirmación manual vía WhatsApp por parte de la administración del salón.
            </div>
          </div>
        ) : (
          <p className="text-sm text-[#8A92A6]">No hay servicios disponibles actualmente.</p>
        )}
      </aside>
    </div>
  );
}
