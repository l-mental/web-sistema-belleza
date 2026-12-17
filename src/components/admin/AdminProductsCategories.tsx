import { useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api.ts';
import { formatCurrency } from '../../lib/whatsapp.ts';
import type { AdminSalonState, Category, Product } from '../../types/salon.ts';
import { SalonImage } from '../SalonImage.tsx';
import { ImageInputField } from './ImageInputField.tsx';

interface AdminCatalogProps {
  data: AdminSalonState;
  onRefresh: () => void;
}

export function AdminProducts({ data, onRefresh }: AdminCatalogProps) {
  const { products, categories, settings } = data;
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('0');
  const [stock, setStock] = useState('0');
  const [minStock, setMinStock] = useState('3');
  const [sku, setSku] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [featured, setFeatured] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function openNew() {
    setEditing(null);
    setName('');
    setCategoryId(categories[0]?.id || '');
    setDescription('');
    setPrice('95');
    setStock('10');
    setMinStock('3');
    setSku('');
    setImageUrl('');
    setFeatured(false);
    setEnabled(true);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(p: Product) {
    setEditing(p);
    setName(p.name);
    setCategoryId(p.categoryId);
    setDescription(p.description);
    setPrice(String(p.price));
    setStock(String(p.stock));
    setMinStock(String(p.minStock));
    setSku(p.sku);
    setImageUrl(p.imageUrl);
    setFeatured(p.featured);
    setEnabled(p.enabled);
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        name,
        categoryId,
        description,
        price: Number(price),
        stock: Number(stock),
        minStock: Number(minStock),
        sku,
        imageUrl,
        featured,
        enabled,
      };
      if (editing) {
        await api.updateProduct(editing.id, payload);
      } else {
        await api.createProduct(payload);
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar producto.');
    }
  }

  async function toggleEnabled(p: Product) {
    await api.updateProduct(p.id, { enabled: !p.enabled });
    onRefresh();
  }

  async function handleDelete(p: Product) {
    await api.deleteProduct(p.id);
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#232D42]">Gestión de Productos</h1>
          <p className="text-sm text-[#8A92A6] mt-0.5">Administra el catálogo de la tienda virtual, precios, imágenes y estado.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3A57E8] text-white text-xs font-semibold rounded-md hover:bg-[#2E46BA]"
        >
          <Plus className="w-4 h-4" /> Nuevo producto
        </button>
      </div>

      <div className="hope-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EEEEEE] bg-[#F5F6FA] text-xs font-semibold text-[#8A92A6]">
                <th className="py-3 px-4">Producto</th>
                <th className="py-3 px-4">Categoría</th>
                <th className="py-3 px-4 text-right">Precio</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEEEEE] text-sm">
              {products.map((p) => {
                const catName = categories.find((c) => c.id === p.categoryId)?.name || 'Sin categoría';
                return (
                  <tr key={p.id} className="hover:bg-[#F5F6FA]/70">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded overflow-hidden border border-[#EEEEEE] shrink-0">
                          <SalonImage src={p.imageUrl} alt={p.name} aspectClass="aspect-square" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#232D42]">{p.name}</p>
                          <p className="text-xs font-mono text-[#8A92A6]">{p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#232D42]">{catName}</td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums text-[#232D42]">
                      {formatCurrency(p.price, settings.currencySymbol)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <span
                        className={`font-semibold ${
                          p.stock === 0 ? 'text-[#C03221]' : p.stock <= p.minStock ? 'text-[#F16A1B]' : 'text-[#232D42]'
                        }`}
                      >
                        {p.stock} u.
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleEnabled(p)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded border ${
                          p.enabled
                            ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#1AA053]'
                            : 'border-[#EEEEEE] bg-[#F5F6FA] text-[#8A92A6]'
                        }`}
                      >
                        {p.enabled ? 'Habilitado' : 'Inhabilitado'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-1.5 rounded border border-[#EEEEEE] text-[#8A92A6] hover:text-[#3A57E8]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="p-1.5 rounded border border-[#EEEEEE] text-[#8A92A6] hover:text-[#C03221]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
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
                {editing ? 'Editar Producto' : 'Nuevo Producto'}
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
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
                <label className="block text-xs font-semibold mb-1">Stock *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stock Mín.</label>
                <input
                  type="number"
                  min={0}
                  value={minStock}
                  onChange={(e) => setMinStock(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">SKU</label>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md font-mono"
                />
              </div>
            </div>
            <ImageInputField value={imageUrl} onChange={setImageUrl} label="Imagen del producto" />
            <div className="flex items-center gap-6 text-sm pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
                <span>Habilitado en tienda</span>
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
                Guardar producto
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminCategories({ data, onRefresh }: AdminCatalogProps) {
  const { categories, products } = data;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editing, setEditing] = useState<Category | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (editing) {
        await api.updateCategory(editing.id, { name, description });
        setEditing(null);
      } else {
        await api.createCategory({ name, description, enabled: true });
      }
      setName('');
      setDescription('');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar categoría.');
    }
  }

  async function handleToggle(cat: Category) {
    await api.updateCategory(cat.id, { enabled: !cat.enabled });
    onRefresh();
  }

  async function handleDelete(cat: Category) {
    setError(null);
    try {
      await api.deleteCategory(cat.id);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la categoría.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#232D42]">Categorías de Productos</h1>
        <p className="text-sm text-[#8A92A6] mt-0.5">Clasificación y orden del catálogo en la tienda virtual.</p>
      </div>

      {error && <div className="p-3 bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-sm rounded-md">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-4 hope-card p-5 space-y-4">
          <h2 className="font-bold text-[#232D42]">{editing ? 'Editar Categoría' : 'Nueva Categoría'}</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Nombre *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Cuidado Capilar"
              className="w-full px-3 py-2 text-sm border border-[#EEEEEE] rounded-md"
            />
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
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-2 bg-[#3A57E8] text-white text-xs font-semibold rounded-md">
              {editing ? 'Actualizar' : 'Crear categoría'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setName('');
                  setDescription('');
                }}
                className="px-3 py-2 border border-[#EEEEEE] text-xs rounded-md"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 hope-card divide-y divide-[#EEEEEE]">
          {categories.map((cat) => {
            const count = products.filter((p) => p.categoryId === cat.id).length;
            return (
              <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-[#232D42]">
                    {cat.name} <span className="text-xs text-[#8A92A6] tabular-nums ml-2">({count} productos)</span>
                  </p>
                  {cat.description && <p className="text-xs text-[#8A92A6] mt-0.5">{cat.description}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(cat)}
                    className={`text-xs font-semibold px-2.5 py-1 rounded border ${
                      cat.enabled ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#1AA053]' : 'border-[#EEEEEE] bg-[#F5F6FA] text-[#8A92A6]'
                    }`}
                  >
                    {cat.enabled ? 'Activa' : 'Oculta'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(cat);
                      setName(cat.name);
                      setDescription(cat.description);
                    }}
                    className="p-1.5 rounded border border-[#EEEEEE] text-[#8A92A6] hover:text-[#3A57E8]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    className="p-1.5 rounded border border-[#EEEEEE] text-[#8A92A6] hover:text-[#C03221]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
