import { useState } from 'react';
import { Check, Edit3, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api.ts';
import { DAY_LABELS, DAY_ORDER } from '../../lib/whatsapp.ts';
import type { AdminSalonState, BusinessSettings, GalleryItem } from '../../types/salon.ts';
import { SalonImage } from '../SalonImage.tsx';
import { ImageInputField } from './ImageInputField.tsx';

interface Props {
  data: AdminSalonState;
  onRefresh: () => void;
}

export function AdminGallery({ data, onRefresh }: Props) {
  const { gallery, professionals } = data;
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GalleryItem | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Colorimetría');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [professionalId, setProfessionalId] = useState('');
  const [published, setPublished] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function openNew() {
    setEditing(null);
    setTitle('');
    setCategory('Colorimetría');
    setDescription('');
    setImageUrl('');
    setProfessionalId(professionals[0]?.id || '');
    setPublished(true);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(item: GalleryItem) {
    setEditing(item);
    setTitle(item.title);
    setCategory(item.category);
    setDescription(item.description);
    setImageUrl(item.imageUrl);
    setProfessionalId(item.professionalId || '');
    setPublished(item.published);
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const payload = { title, category, description, imageUrl, professionalId: professionalId || undefined, published };
      if (editing) {
        await api.updateGalleryItem(editing.id, payload);
      } else {
        await api.createGalleryItem(payload);
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la fotografía.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#232D42]">Gestión de Galería</h1>
          <p className="text-sm text-[#8A92A6] mt-0.5">Publica y administra los trabajos realizados para el portal de clientes.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3A57E8] text-white text-xs font-semibold rounded-md hover:bg-[#2E46BA]"
        >
          <Plus className="w-4 h-4" /> Subir fotografía
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {gallery.map((item) => (
          <div key={item.id} className="hope-card overflow-hidden flex flex-col">
            <SalonImage src={item.imageUrl} alt={item.title} subtitle={item.category} aspectClass="aspect-[4/3]" />
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <p className="text-xs font-medium text-[#3A57E8]">
                  {item.category} {item.professionalName ? `· ${item.professionalName}` : ''}
                </p>
                <h2 className="text-lg font-bold text-[#232D42] mt-0.5">{item.title}</h2>
                <p className="text-xs text-[#8A92A6] mt-1 line-clamp-2">{item.description}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#EEEEEE]">
                <button
                  type="button"
                  onClick={async () => {
                    await api.updateGalleryItem(item.id, { published: !item.published });
                    onRefresh();
                  }}
                  className={`text-xs font-semibold px-2.5 py-1 rounded border ${
                    item.published
                      ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#1AA053]'
                      : 'border-[#EEEEEE] bg-[#F5F6FA] text-[#8A92A6]'
                  }`}
                >
                  {item.published ? 'Publicada' : 'Oculta'}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="p-1.5 rounded border border-[#EEEEEE] text-[#8A92A6] hover:text-[#3A57E8]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.deleteGalleryItem(item.id);
                      onRefresh();
                    }}
                    className="p-1.5 rounded border border-[#EEEEEE] text-[#8A92A6] hover:text-[#C03221]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#232D42]/45 flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <form
            onSubmit={handleSubmit}
            className="hope-card max-w-lg w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3">
              <h2 className="text-xl font-bold text-[#232D42]">
                {editing ? 'Editar Fotografía' : 'Nueva Fotografía'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-[#8A92A6]">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <div className="p-3 bg-[#FEE2E2] text-[#991B1B] text-xs rounded">{error}</div>}
            <div>
              <label className="block text-xs font-semibold mb-1">Título *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Categoría</label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Profesional autor</label>
                <select
                  value={professionalId}
                  onChange={(e) => setProfessionalId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                >
                  <option value="">General del salón</option>
                  {professionals.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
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
            <ImageInputField value={imageUrl} onChange={setImageUrl} label="Archivo o URL de fotografía *" />
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
              <span>Publicar en el portal público</span>
            </label>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEEEEE]">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-[#EEEEEE] rounded-md">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold bg-[#3A57E8] text-white rounded-md">
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminSettings({ data, onRefresh }: Props) {
  const [form, setForm] = useState<BusinessSettings>(JSON.parse(JSON.stringify(data.settings)));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await api.updateSettings(form);
      setSaved(true);
      onRefresh();
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#232D42]">Configuración General</h1>
        <p className="text-sm text-[#8A92A6] mt-0.5">
          Datos del negocio, número de WhatsApp receptor de solicitudes y horarios generales del salón.
        </p>
      </div>

      <form onSubmit={handleSave} className="hope-card p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Nombre del salón *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Eslogan / Subtítulo</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Presentación del negocio</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Dirección</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Ciudad / Distrito</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Número WhatsApp *</label>
            <input
              type="text"
              required
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="51987654321"
              className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Teléfono visible</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Correo de contacto</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Instagram</label>
            <input
              type="text"
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Símbolo de moneda</label>
            <input
              type="text"
              value={form.currencySymbol}
              onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
            />
          </div>
        </div>

        <div className="border-t border-[#EEEEEE] pt-4 space-y-2.5">
          <p className="text-xs font-semibold text-[#232D42]">Horarios de atención del salón</p>
          {DAY_ORDER.map((day) => (
            <div key={day} className="flex items-center gap-3 text-xs">
              <label className="w-28 inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.hours[day].enabled}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      hours: { ...form.hours, [day]: { ...form.hours[day], enabled: e.target.checked } },
                    })
                  }
                />
                <span>{DAY_LABELS[day]}</span>
              </label>
              <input
                type="time"
                disabled={!form.hours[day].enabled}
                value={form.hours[day].open}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hours: { ...form.hours, [day]: { ...form.hours[day], open: e.target.value } },
                  })
                }
                className="px-2.5 py-1 border border-[#EEEEEE] rounded tabular-nums disabled:opacity-40"
              />
              <span>a</span>
              <input
                type="time"
                disabled={!form.hours[day].enabled}
                value={form.hours[day].close}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hours: { ...form.hours, [day]: { ...form.hours[day], close: e.target.value } },
                  })
                }
                className="px-2.5 py-1 border border-[#EEEEEE] rounded tabular-nums disabled:opacity-40"
              />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EEEEEE]">
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1AA053]">
              <Check className="w-4 h-4" /> Configuración guardada y sincronizada
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#3A57E8] text-white text-sm font-semibold rounded-md hover:bg-[#2E46BA] disabled:opacity-50"
          >
            {saving ? 'Guardando...' : 'Guardar configuración'}
          </button>
        </div>
      </form>
    </div>
  );
}
