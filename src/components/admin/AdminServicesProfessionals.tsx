import { useState } from 'react';
import { CalendarOff, Clock, Edit3, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api.ts';
import { DAY_LABELS, DAY_ORDER, formatCurrency } from '../../lib/whatsapp.ts';
import type {
  AdminSalonState,
  DayKey,
  DaySchedule,
  Professional,
  ProfessionalStatus,
  Service,
} from '../../types/salon.ts';
import { SalonImage } from '../SalonImage.tsx';
import { ImageInputField } from './ImageInputField.tsx';

interface Props {
  data: AdminSalonState;
  onRefresh: () => void;
}

const DEFAULT_SCHEDULE: Record<DayKey, DaySchedule> = {
  mon: { open: '09:30', close: '20:00', enabled: true },
  tue: { open: '09:30', close: '20:00', enabled: true },
  wed: { open: '09:30', close: '20:00', enabled: true },
  thu: { open: '09:30', close: '20:30', enabled: true },
  fri: { open: '09:30', close: '20:30', enabled: true },
  sat: { open: '09:00', close: '19:00', enabled: true },
  sun: { open: '10:00', close: '15:00', enabled: false },
};

export function AdminServices({ data, onRefresh }: Props) {
  const { services, settings } = data;
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Estilismo');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('120');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [imageUrl, setImageUrl] = useState('');
  const [featured, setFeatured] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function openNew() {
    setEditing(null);
    setName('');
    setCategory('Estilismo');
    setDescription('');
    setPrice('120');
    setDurationMinutes('60');
    setImageUrl('');
    setFeatured(false);
    setEnabled(true);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(s: Service) {
    setEditing(s);
    setName(s.name);
    setCategory(s.category);
    setDescription(s.description);
    setPrice(String(s.price));
    setDurationMinutes(String(s.durationMinutes));
    setImageUrl(s.imageUrl);
    setFeatured(s.featured);
    setEnabled(s.enabled);
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        name,
        category,
        description,
        price: Number(price),
        durationMinutes: Number(durationMinutes),
        imageUrl,
        featured,
        enabled,
      };
      if (editing) {
        await api.updateService(editing.id, payload);
      } else {
        await api.createService(payload);
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar servicio.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#232D42]">Gestión de Servicios</h1>
          <p className="text-sm text-[#8A92A6] mt-0.5">Precios, duración, imágenes y habilitación en el portal público.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3A57E8] text-white text-xs font-semibold rounded-md hover:bg-[#2E46BA]"
        >
          <Plus className="w-4 h-4" /> Nuevo servicio
        </button>
      </div>

      <div className="hope-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EEEEEE] bg-[#F5F6FA] text-xs font-semibold text-[#8A92A6]">
                <th className="py-3 px-4">Servicio</th>
                <th className="py-3 px-4">Categoría</th>
                <th className="py-3 px-4">Duración</th>
                <th className="py-3 px-4 text-right">Precio</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEEEEE] text-sm">
              {services.map((srv) => (
                <tr key={srv.id} className="hover:bg-[#F5F6FA]/70">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded overflow-hidden border border-[#EEEEEE] shrink-0">
                        <SalonImage src={srv.imageUrl} alt={srv.name} aspectClass="aspect-square" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#232D42]">{srv.name}</p>
                        <p className="text-xs text-[#8A92A6] truncate max-w-xs">{srv.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#232D42]">{srv.category}</td>
                  <td className="py-3 px-4 text-xs text-[#232D42] tabular-nums">{srv.durationMinutes} min</td>
                  <td className="py-3 px-4 text-right font-bold tabular-nums text-[#232D42]">
                    {formatCurrency(srv.price, settings.currencySymbol)}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.updateService(srv.id, { enabled: !srv.enabled });
                        onRefresh();
                      }}
                      className={`text-xs font-semibold px-2.5 py-1 rounded border ${
                        srv.enabled
                          ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#1AA053]'
                          : 'border-[#EEEEEE] bg-[#F5F6FA] text-[#8A92A6]'
                      }`}
                    >
                      {srv.enabled ? 'Habilitado' : 'Inhabilitado'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(srv)}
                        className="p-1.5 rounded border border-[#EEEEEE] text-[#8A92A6] hover:text-[#3A57E8]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteService(srv.id);
                          onRefresh();
                        }}
                        className="p-1.5 rounded border border-[#EEEEEE] text-[#8A92A6] hover:text-[#C03221]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#232D42]/45 flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <form
            onSubmit={handleSubmit}
            className="hope-card max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
              <h2 className="text-xl font-bold text-[#232D42]">
                {editing ? 'Editar Servicio' : 'Nuevo Servicio'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-[#8A92A6]">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <div className="p-3 bg-[#FEE2E2] text-[#991B1B] text-xs rounded">{error}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Nombre *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Categoría *</label>
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Descripción</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Precio *</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Duración (minutos) *</label>
                <input
                  type="number"
                  min={15}
                  step={15}
                  required
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md tabular-nums"
                />
              </div>
            </div>
            <ImageInputField value={imageUrl} onChange={setImageUrl} label="Imagen del servicio" />
            <div className="flex items-center gap-6 text-sm pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
                <span>Habilitado</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                <span>Destacado en inicio</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEEEEE]">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-[#EEEEEE] rounded-md">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold bg-[#3A57E8] text-white rounded-md">
                Guardar servicio
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminProfessionals({ data, onRefresh }: Props) {
  const { professionals, services, reservations } = data;
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Professional | null>(null);

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [bio, setBio] = useState('');
  const [specialtiesText, setSpecialtiesText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [status, setStatus] = useState<ProfessionalStatus>('active');
  const [availableForBooking, setAvailableForBooking] = useState(true);
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [schedule, setSchedule] = useState<Record<DayKey, DaySchedule>>(DEFAULT_SCHEDULE);
  const [error, setError] = useState<string | null>(null);

  const [blockModalPro, setBlockModalPro] = useState<Professional | null>(null);
  const [blockDate, setBlockDate] = useState('');
  const [blockFullDay, setBlockFullDay] = useState(true);
  const [blockStart, setBlockStart] = useState('12:00');
  const [blockEnd, setBlockEnd] = useState('15:00');
  const [blockReason, setBlockReason] = useState('Capacitación / Permiso');

  function openNew() {
    setEditing(null);
    setName('');
    setRole('');
    setBio('');
    setSpecialtiesText('');
    setImageUrl('');
    setStatus('active');
    setAvailableForBooking(true);
    setServiceIds(services.map((s) => s.id));
    setSchedule(JSON.parse(JSON.stringify(DEFAULT_SCHEDULE)));
    setError(null);
    setModalOpen(true);
  }

  function openEdit(pro: Professional) {
    setEditing(pro);
    setName(pro.name);
    setRole(pro.role);
    setBio(pro.bio);
    setSpecialtiesText(pro.specialties.join(', '));
    setImageUrl(pro.imageUrl);
    setStatus(pro.status);
    setAvailableForBooking(pro.availableForBooking);
    setServiceIds(pro.serviceIds);
    setSchedule(JSON.parse(JSON.stringify(pro.schedule)));
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        name,
        role,
        bio,
        specialties: specialtiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        imageUrl,
        status,
        availableForBooking,
        serviceIds,
        schedule,
      };
      if (editing) {
        await api.updateProfessional(editing.id, payload);
      } else {
        await api.createProfessional(payload);
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar profesional.');
    }
  }

  async function handleAddBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!blockModalPro || !blockDate) return;
    const updated = await api.addBlockedSlot(blockModalPro.id, {
      date: blockDate,
      fullDay: blockFullDay,
      startTime: blockFullDay ? undefined : blockStart,
      endTime: blockFullDay ? undefined : blockEnd,
      reason: blockReason,
    });
    setBlockModalPro(updated);
    setBlockDate('');
    onRefresh();
  }

  async function handleRemoveBlock(proId: string, blockId: string) {
    const updated = await api.removeBlockedSlot(proId, blockId);
    setBlockModalPro(updated);
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#232D42]">Gestión de Profesionales</h1>
          <p className="text-sm text-[#8A92A6] mt-0.5">
            Perfiles, asignación de servicios, horarios, bloqueo de fechas y conservación de historial de citas.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3A57E8] text-white text-xs font-semibold rounded-md hover:bg-[#2E46BA]"
        >
          <Plus className="w-4 h-4" /> Nuevo profesional
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {professionals.map((pro) => {
          const historyCount = reservations.filter((r) => r.professionalId === pro.id).length;
          return (
            <div key={pro.id} className="hope-card overflow-hidden flex flex-col">
              <SalonImage src={pro.imageUrl} alt={pro.name} subtitle={pro.role} aspectClass="aspect-[4/3]" />
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        pro.status === 'active'
                          ? 'text-[#1AA053]'
                          : pro.status === 'blocked'
                          ? 'text-[#C03221]'
                          : 'text-[#8A92A6]'
                      }`}
                    >
                      {pro.status === 'active' ? 'Activo' : pro.status === 'blocked' ? 'Bloqueado' : 'Inhabilitado'}
                    </span>
                    <span className="text-xs text-[#8A92A6] tabular-nums">{historyCount} citas en historial</span>
                  </div>
                  <h2 className="text-lg font-bold text-[#232D42] mt-1">{pro.name}</h2>
                  <p className="text-xs font-medium text-[#3A57E8]">{pro.role}</p>
                  <p className="text-xs text-[#8A92A6] mt-2 line-clamp-2">{pro.bio}</p>
                  <p className="text-xs text-[#8A92A6] mt-2 tabular-nums">
                    Bloqueos: {pro.blockedSlots.length} ·{' '}
                    {pro.availableForBooking ? 'Admite reservas' : 'Agenda cerrada'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#EEEEEE]">
                  <button
                    type="button"
                    onClick={() => openEdit(pro)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#EEEEEE] rounded hover:bg-[#F5F6FA]"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlockModalPro(pro)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#EEEEEE] rounded hover:bg-[#F5F6FA]"
                  >
                    <CalendarOff className="w-3.5 h-3.5" /> Bloqueos ({pro.blockedSlots.length})
                  </button>
                  <select
                    value={pro.status}
                    onChange={async (e) => {
                      await api.updateProfessional(pro.id, { status: e.target.value as ProfessionalStatus });
                      onRefresh();
                    }}
                    className="ml-auto px-2 py-1 text-xs border border-[#EEEEEE] rounded bg-[#F5F6FA]"
                  >
                    <option value="active">Activo</option>
                    <option value="inactive">Inhabilitar</option>
                    <option value="blocked">Bloquear</option>
                  </select>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#232D42]/45 flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <form
            onSubmit={handleSubmit}
            className="hope-card max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
              <h2 className="text-xl font-bold text-[#232D42]">
                {editing ? 'Editar Profesional' : 'Registrar Profesional'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-[#8A92A6]">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <div className="p-3 bg-[#FEE2E2] text-[#991B1B] text-xs rounded">{error}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Nombre completo *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Cargo / Rol *</label>
                <input
                  type="text"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Descripción profesional</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Especialidades (separadas por coma)</label>
                <input
                  type="text"
                  value={specialtiesText}
                  onChange={(e) => setSpecialtiesText(e.target.value)}
                  placeholder="Balayage, Corte, Colorimetría"
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Estado</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProfessionalStatus)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                >
                  <option value="active">Activo</option>
                  <option value="inactive">Inhabilitado</option>
                  <option value="blocked">Bloqueado</option>
                </select>
              </div>
            </div>

            <ImageInputField value={imageUrl} onChange={setImageUrl} label="Fotografía del profesional" />

            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={availableForBooking}
                onChange={(e) => setAvailableForBooking(e.target.checked)}
              />
              <span>Habilitado para recibir reservas en el portal</span>
            </label>

            <div className="border-t border-[#EEEEEE] pt-3 space-y-2">
              <p className="text-xs font-semibold text-[#232D42]">Servicios asignados</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {services.map((s) => (
                  <label key={s.id} className="inline-flex items-center gap-2 text-xs text-[#232D42] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={serviceIds.includes(s.id)}
                      onChange={(e) => {
                        if (e.target.checked) setServiceIds([...serviceIds, s.id]);
                        else setServiceIds(serviceIds.filter((id) => id !== s.id));
                      }}
                    />
                    <span>{s.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="border-t border-[#EEEEEE] pt-3 space-y-2">
              <p className="text-xs font-semibold text-[#232D42] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#3A57E8]" /> Horario semanal
              </p>
              <div className="space-y-2">
                {DAY_ORDER.map((day) => (
                  <div key={day} className="flex items-center gap-3 text-xs">
                    <label className="w-24 inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={schedule[day].enabled}
                        onChange={(e) =>
                          setSchedule({ ...schedule, [day]: { ...schedule[day], enabled: e.target.checked } })
                        }
                      />
                      <span>{DAY_LABELS[day]}</span>
                    </label>
                    <input
                      type="time"
                      disabled={!schedule[day].enabled}
                      value={schedule[day].open}
                      onChange={(e) => setSchedule({ ...schedule, [day]: { ...schedule[day], open: e.target.value } })}
                      className="px-2 py-1 border border-[#EEEEEE] rounded tabular-nums disabled:opacity-40"
                    />
                    <span>a</span>
                    <input
                      type="time"
                      disabled={!schedule[day].enabled}
                      value={schedule[day].close}
                      onChange={(e) => setSchedule({ ...schedule, [day]: { ...schedule[day], close: e.target.value } })}
                      className="px-2 py-1 border border-[#EEEEEE] rounded tabular-nums disabled:opacity-40"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEEEEE]">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-[#EEEEEE] rounded-md">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold bg-[#3A57E8] text-white rounded-md">
                Guardar profesional
              </button>
            </div>
          </form>
        </div>
      )}

      {blockModalPro && (
        <div className="fixed inset-0 z-50 bg-[#232D42]/45 flex items-center justify-center p-4" onClick={() => setBlockModalPro(null)}>
          <div
            className="hope-card max-w-lg w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
              <div>
                <h2 className="text-xl font-bold text-[#232D42]">Bloqueos de Agenda</h2>
                <p className="text-xs text-[#8A92A6]">{blockModalPro.name}</p>
              </div>
              <button type="button" onClick={() => setBlockModalPro(null)} className="p-1.5 text-[#8A92A6]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddBlock} className="space-y-3 bg-[#F5F6FA] border border-[#EEEEEE] p-4 rounded-md">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Fecha *</label>
                  <input
                    type="date"
                    required
                    value={blockDate}
                    onChange={(e) => setBlockDate(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm bg-white border border-[#EEEEEE] rounded tabular-nums"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={blockFullDay}
                      onChange={(e) => setBlockFullDay(e.target.checked)}
                    />
                    <span>Bloquear todo el día</span>
                  </label>
                </div>
              </div>
              {!blockFullDay && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Desde</label>
                    <input
                      type="time"
                      value={blockStart}
                      onChange={(e) => setBlockStart(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm bg-white border border-[#EEEEEE] rounded tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Hasta</label>
                    <input
                      type="time"
                      value={blockEnd}
                      onChange={(e) => setBlockEnd(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm bg-white border border-[#EEEEEE] rounded tabular-nums"
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1">Motivo</label>
                <input
                  type="text"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-white border border-[#EEEEEE] rounded"
                />
              </div>
              <button type="submit" className="w-full py-2 bg-[#3A57E8] text-white text-xs font-semibold rounded">
                Agregar bloqueo
              </button>
            </form>

            <div className="divide-y divide-[#EEEEEE] max-h-52 overflow-y-auto">
              {blockModalPro.blockedSlots.length === 0 ? (
                <p className="text-xs text-[#8A92A6] py-4 text-center">No hay bloqueos programados.</p>
              ) : (
                blockModalPro.blockedSlots.map((b) => (
                  <div key={b.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-[#232D42] tabular-nums">
                        {b.date} · {b.fullDay ? 'Todo el día' : `${b.startTime} – ${b.endTime}`}
                      </p>
                      <p className="text-[#8A92A6]">{b.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveBlock(blockModalPro.id, b.id)}
                      className="text-[#C03221] font-medium hover:underline"
                    >
                      Quitar
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
