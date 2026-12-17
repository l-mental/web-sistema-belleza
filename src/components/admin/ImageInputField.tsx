import { useState } from 'react';
import { Upload } from 'lucide-react';
import { api } from '../../lib/api.ts';

const PRESET_ASSETS = [
  { label: 'Salón Interior', url: '/src/assets/images/hero_salon_interior_1797468632305.jpg' },
  { label: 'Balayage', url: '/src/assets/images/service_balayage_hair_1797468633822.jpg' },
  { label: 'Spa Facial', url: '/src/assets/images/service_facial_spa_1797468634457.jpg' },
  { label: 'Elixir Ámbar', url: '/src/assets/images/product_botanical_serum_1797468633247.jpg' },
  { label: 'Mascarilla Seda', url: '/src/assets/images/product_silk_mask_1797468634587.jpg' },
  { label: 'Retrato Estilista', url: '/src/assets/images/stylist_portrait_lead_1797468634139.jpg' },
];

interface ImageInputFieldProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

export function ImageInputField({ value, onChange, label = 'Fotografía' }: ImageInputFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await api.uploadImage(String(reader.result), file.name);
        onChange(res.url);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Error al subir imagen');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-[#232D42]">{label}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="URL de imagen o sube un archivo..."
          className="flex-1 px-3 py-2 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
        />
        <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#EEF2FF] border border-[#3A57E8]/20 text-xs font-semibold text-[#3A57E8] rounded-md cursor-pointer hover:bg-[#3A57E8] hover:text-white transition-colors whitespace-nowrap">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? 'Subiendo...' : 'Subir'}</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} className="hidden" />
        </label>
      </div>
      {uploadError && <p className="text-xs text-[#C03221]">{uploadError}</p>}
      <div className="flex flex-wrap gap-1.5">
        {PRESET_ASSETS.map((preset) => (
          <button
            key={preset.url}
            type="button"
            onClick={() => onChange(preset.url)}
            className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors ${
              value === preset.url
                ? 'bg-[#3A57E8] text-white border-[#3A57E8]'
                : 'bg-[#F5F6FA] text-[#8A92A6] border-[#EEEEEE] hover:border-[#3A57E8] hover:text-[#232D42]'
            }`}
          >
            {preset.label}
          </button>
        ))}
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="px-2 py-1 text-[11px] rounded border border-[#EEEEEE] text-[#8A92A6] hover:text-[#C03221]"
          >
            Quitar
          </button>
        )}
      </div>
    </div>
  );
}
