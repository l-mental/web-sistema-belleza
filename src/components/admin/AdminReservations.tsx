import { useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, Check, Edit3, List, Plus, Search, X, XCircle } from 'lucide-react';
import { api } from '../../lib/api.ts';
import { formatCurrency } from '../../lib/whatsapp.ts';
import type { AdminSalonState, AvailabilitySlot, Reservation, ReservationStatus } from '../../types/salon.ts';

interface AdminReservationsProps {
  data: AdminSalonState;
  onRefresh: () => void;
}

function getTodayStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function ReservationStatusBadge({ status }: { status: ReservationStatus }) {
  if (status === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1AA053]">
        <Check className="w-3.5 h-3.5" /> Confirmada
      </span>
    );
  }
  if (status === 'cancelled') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C03221]">
        <XCircle className="w-3.5 h-3.5" /> Cancelada
      </span>
    );
  }
  return <span className="text-xs font-semibold text-[#F16A1B]">Pendiente</span>;
}

export function AdminReservations({ data, onRefresh }: AdminReservationsProps) {
  const { reservations, services, professionals, settings } = data;
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ReservationStatus>('all');
  const [proFilter, setProFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [calendarDate, setCalendarDate] = useState<string>(getTodayStr());

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Reservation | null>(null);
  const [formServiceId, setFormServiceId] = useState(services[0]?.id || '');
  const [formProId, setFormProId] = useState(professionals[0]?.id || '');
  const [formDate, setFormDate] = useState(getTodayStr());
  const [formTime, setFormTime] = useState('');
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formStatus, setFormStatus] = useState<ReservationStatus>('confirmed');
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [closedReason, setClosedReason] = useState<string | undefined>(undefined);

  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!modalOpen || !formServiceId || !formProId || !formDate) return;
    let cancelled = false;
    api
      .getAvailability({
        professionalId: formProId,
        date: formDate,
        serviceId: formServiceId,
        excludeReservationId: editing?.id,
        admin: true,
      })
      .then((res) => {
        if (!cancelled) {
          setSlots(res.slots);
          setClosedReason(res.closedReason);
          if (!res.slots.some((s) => s.time === formTime && s.available)) {
            const first = res.slots.find((s) => s.available);
            setFormTime(first?.time || '');
          }
        }
      })
      .catch(() => {
        if (!cancelled) setSlots([]);
      });
    return () => {
      cancelled = true;
    };
  }, [modalOpen, formServiceId, formProId, formDate, editing?.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reservations.filter((r) => {
      const sOk = statusFilter === 'all' || r.status === statusFilter;
      const pOk = proFilter === 'all' || r.professionalId === proFilter;
      const dOk = !dateFilter || r.date === dateFilter;
      const tOk =
        !q ||
        r.code.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.serviceName.toLowerCase().includes(q);
      return sOk && pOk && dOk && tOk;
    });
  }, [reservations, search, statusFilter, proFilter, dateFilter]);

  const calendarDayReservations = useMemo(() => {
    return reservations.filter((r) => r.date === calendarDate).sort((a, b) => a.time.localeCompare(b.time));
  }, [reservations, calendarDate]);

  function openNewModal() {
    setEditing(null);
    setFormServiceId(services.find((s) => s.enabled)?.id || services[0]?.id || '');
    setFormProId(professionals.find((p) => p.status === 'active')?.id || professionals[0]?.id || '');
    setFormDate(viewMode === 'calendar' ? calendarDate : getTodayStr());
    setFormTime('');
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormNotes('');
    setFormStatus('confirmed');
    setModalError(null);
    setModalOpen(true);
  }

  function openEditModal(r: Reservation) {
    setEditing(r);
    setFormServiceId(r.serviceId);
    setFormProId(r.professionalId);
    setFormDate(r.date);
    setFormTime(r.time);
    setFormName(r.customerName);
    setFormPhone(r.customerPhone);
    setFormEmail(r.customerEmail || '');
    setFormNotes(r.notes || '');
    setFormStatus(r.status);
    setModalError(null);
    setModalOpen(true);
  }

  async function handleSaveModal(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    if (!formTime && formStatus !== 'cancelled') {
      setModalError('Selecciona un horario disponible.');
      return;
    }
    setBusyId(editing?.id || 'new');
    try {
      const payload = {
        serviceId: formServiceId,
        professionalId: formProId,
        date: formDate,
        time: formTime || editing?.time || '10:00',
        customerName: formName,
        customerPhone: formPhone,
        customerEmail: formEmail || undefined,
        notes: formNotes || undefined,
        status: formStatus,
      };
      if (editing) {
        await api.updateReservation(editing.id, payload);
      } else {
        await api.createAdminReservation(payload);
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'No se pudo guardar la reserva.');
    } finally {
      setBusyId(null);
    }
  }

  async function quickStatus(res: Reservation, status: ReservationStatus) {
    setError(null);
    setBusyId(res.id);
    try {
      await api.updateReservation(res.id, { status });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la reserva.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#232D42]">Gestión de Reservas</h1>
          <p className="text-sm text-[#8A92A6] mt-0.5">
            Control de disponibilidad por profesional y prevención automática de citas duplicadas.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-white border border-[#EEEEEE] rounded-md">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded ${
                viewMode === 'list' ? 'bg-[#3A57E8] text-white' : 'text-[#8A92A6]'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Lista
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded ${
                viewMode === 'calendar' ? 'bg-[#3A57E8] text-white' : 'text-[#8A92A6]'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" /> Calendario
            </button>
          </div>
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3A57E8] text-white text-xs font-semibold rounded-md hover:bg-[#2E46BA]"
          >
            <Plus className="w-4 h-4" /> Nueva reserva
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-sm rounded-md">{error}</div>
      )}

      {viewMode === 'list' ? (
        <>
          <div className="hope-card p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#8A92A6] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por código, cliente o servicio..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F5F6FA] border border-[#EEEEEE] rounded-md"
              />
            </div>
            <select
              value={proFilter}
              onChange={(e) => setProFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-[#F5F6FA] border border-[#EEEEEE] rounded-md"
            >
              <option value="all">Todos los profesionales</option>
              {professionals.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-[#F5F6FA] border border-[#EEEEEE] rounded-md tabular-nums"
            />
            <div className="flex items-center gap-1 p-1 bg-[#F5F6FA] rounded-md">
              {(
                [
                  ['all', 'Todas'],
                  ['pending', 'Pendientes'],
                  ['confirmed', 'Confirmadas'],
                  ['cancelled', 'Canceladas'],
                ] as ['all' | ReservationStatus, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded ${
                    statusFilter === key ? 'bg-[#3A57E8] text-white shadow-sm' : 'text-[#8A92A6]'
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
                    <th className="py-3 px-4">Fecha & Hora</th>
                    <th className="py-3 px-4">Cliente</th>
                    <th className="py-3 px-4">Servicio</th>
                    <th className="py-3 px-4">Profesional</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEEEE] text-sm">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[#8A92A6]">
                        No hay reservas registradas para estos criterios.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((r) => (
                      <tr key={r.id} className="hover:bg-[#F5F6FA]/70">
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-[#3A57E8] whitespace-nowrap">
                          {r.code}
                        </td>
                        <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                          <p className="font-semibold text-[#232D42]">{r.date}</p>
                          <p className="text-xs text-[#8A92A6]">
                            {r.time} – {r.endTime}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#232D42]">{r.customerName}</p>
                          <p className="text-xs text-[#8A92A6] tabular-nums">{r.customerPhone}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-[#232D42] font-medium">{r.serviceName}</p>
                          <p className="text-xs text-[#8A92A6] tabular-nums">
                            {r.durationMinutes} min · {formatCurrency(r.servicePrice, settings.currencySymbol)}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-sm text-[#232D42]">{r.professionalName}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <ReservationStatusBadge status={r.status} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(r)}
                              title="Modificar reserva"
                              className="p-1.5 rounded border border-[#EEEEEE] text-[#8A92A6] hover:text-[#3A57E8] hover:bg-[#EEF2FF]"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {r.status !== 'confirmed' && (
                              <button
                                type="button"
                                disabled={busyId === r.id}
                                onClick={() => quickStatus(r, 'confirmed')}
                                className="px-2.5 py-1 text-xs font-semibold bg-[#1AA053] text-white rounded hover:bg-[#158043]"
                              >
                                Confirmar
                              </button>
                            )}
                            {r.status !== 'cancelled' && (
                              <button
                                type="button"
                                disabled={busyId === r.id}
                                onClick={() => quickStatus(r, 'cancelled')}
                                className="px-2.5 py-1 text-xs font-semibold border border-[#FCA5A5] text-[#C03221] rounded hover:bg-[#FEF2F2]"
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
        </>
      ) : (
        <div className="space-y-4">
          <div className="hope-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-[#232D42]">Fecha del calendario:</label>
              <input
                type="date"
                value={calendarDate}
                onChange={(e) => setCalendarDate(e.target.value)}
                className="px-3 py-1.5 text-sm bg-[#F5F6FA] border border-[#EEEEEE] rounded-md tabular-nums"
              />
            </div>
            <p className="text-xs font-medium text-[#3A57E8] tabular-nums">
              {calendarDayReservations.length} citas registradas el {calendarDate}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {professionals.map((pro) => {
              const proCitas = calendarDayReservations.filter((r) => r.professionalId === pro.id);
              const dayBlocks = pro.blockedSlots.filter((b) => b.date === calendarDate);
              return (
                <div key={pro.id} className="hope-card p-5 space-y-4">
                  <div className="border-b border-[#EEEEEE] pb-3 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-[#232D42]">{pro.name}</h3>
                      <p className="text-xs text-[#8A92A6]">{pro.role}</p>
                    </div>
                    <span className="text-xs font-mono font-semibold text-[#3A57E8]">{proCitas.length} citas</span>
                  </div>

                  {dayBlocks.length > 0 && (
                    <div className="p-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded text-xs text-[#991B1B]">
                      {dayBlocks.map((b) => (
                        <p key={b.id}>
                          Bloqueo: {b.fullDay ? 'Todo el día' : `${b.startTime}–${b.endTime}`} ({b.reason})
                        </p>
                      ))}
                    </div>
                  )}

                  {proCitas.length === 0 ? (
                    <p className="text-xs text-[#8A92A6] py-6 text-center">Sin citas agendadas para esta fecha.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {proCitas.map((c) => (
                        <div key={c.id} className="p-3 rounded-md border border-[#EEEEEE] bg-[#F5F6FA] space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-[#3A57E8] tabular-nums">
                              {c.time} – {c.endTime}
                            </span>
                            <ReservationStatusBadge status={c.status} />
                          </div>
                          <p className="font-bold text-[#232D42] text-sm">{c.customerName}</p>
                          <p className="text-[#8A92A6]">{c.serviceName}</p>
                          <div className="flex items-center gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(c)}
                              className="text-[#3A57E8] font-medium hover:underline"
                            >
                              Editar
                            </button>
                            {c.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => quickStatus(c, 'confirmed')}
                                className="text-[#1AA053] font-semibold hover:underline"
                              >
                                Confirmar
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#232D42]/45 flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <form
            onSubmit={handleSaveModal}
            className="hope-card max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
              <h2 className="text-xl font-bold text-[#232D42]">
                {editing ? `Editar Reserva ${editing.code}` : 'Registrar Reserva Manual'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-[#8A92A6]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs rounded-md">
                {modalError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Servicio *</label>
                <select
                  value={formServiceId}
                  onChange={(e) => setFormServiceId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.durationMinutes}m)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Profesional *</label>
                <select
                  value={formProId}
                  onChange={(e) => setFormProId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                >
                  {professionals.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.status})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Fecha *</label>
                <input
                  type="date"
                  required
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Horario disponible *</label>
                <select
                  value={formTime}
                  onChange={(e) => setFormTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md tabular-nums"
                >
                  {slots.filter((s) => s.available).length === 0 ? (
                    <option value="">{closedReason || 'Sin horarios disponibles'}</option>
                  ) : (
                    slots
                      .filter((s) => s.available)
                      .map((s) => (
                        <option key={s.time} value={s.time}>
                          {s.time}
                        </option>
                      ))
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Cliente *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Teléfono *</label>
                <input
                  type="text"
                  required
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Estado</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as ReservationStatus)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                >
                  <option value="pending">Pendiente</option>
                  <option value="confirmed">Confirmada</option>
                  <option value="cancelled">Cancelada</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Notas</label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEEEEE]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm border border-[#EEEEEE] rounded-md text-[#8A92A6]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busyId !== null}
                className="px-4 py-2 text-sm font-semibold bg-[#3A57E8] text-white rounded-md"
              >
                {editing ? 'Guardar cambios' : 'Registrar reserva'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
