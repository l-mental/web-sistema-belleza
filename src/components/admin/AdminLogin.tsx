import { useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { api, setStoredToken } from '../../lib/api.ts';

interface AdminLoginProps {
  salonName: string;
  onSuccess: (email: string) => void;
  onBackToPortal: () => void;
}

export function AdminLogin({ salonName, onSuccess, onBackToPortal }: AdminLoginProps) {
  const [email, setEmail] = useState('admin@atelierlumiere.com');
  const [password, setPassword] = useState('Lumiere2026!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(email, password);
      setStoredToken(res.token);
      onSuccess(res.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de autenticación.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F6FA] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md hope-card overflow-hidden">
        <div className="hope-banner px-7 py-6 text-white">
          <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full bg-white/15 pointer-events-none" aria-hidden="true" />
          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/85 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver al portal público</span>
          </button>
          <div className="pt-3 flex items-center gap-2.5">
            <Lock className="w-5 h-5" />
            <h1 className="text-2xl font-bold">Panel Administrativo</h1>
          </div>
          <p className="text-xs text-white/85 mt-1">{salonName} · Acceso privado de gestión</p>
        </div>

        <div className="p-7 space-y-5">
          {error && (
            <div className="p-3 bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs rounded-md">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#232D42] mb-1">Correo administrativo</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#232D42] mb-1">Contraseña</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EEEEEE] rounded-md focus:outline-none focus:border-[#3A57E8]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-5 bg-[#3A57E8] text-white text-sm font-semibold rounded-md hover:bg-[#2E46BA] disabled:opacity-60 transition-colors"
            >
              {loading ? 'Verificando...' : 'Ingresar al panel'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#EEEEEE] text-xs text-[#8A92A6] space-y-1">
            <p className="font-semibold text-[#232D42]">Acceso de demostración precargado:</p>
            <p className="font-mono text-[#3A57E8]">admin@atelierlumiere.com · Lumiere2026!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
