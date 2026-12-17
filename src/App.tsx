import { useCallback, useEffect, useState } from 'react';
import { AdminLogin } from './components/admin/AdminLogin.tsx';
import { AdminPanel } from './components/admin/AdminPanel.tsx';
import { ClientPortal } from './components/client/ClientPortal.tsx';
import { api, getStoredToken, setStoredToken } from './lib/api.ts';
import type { AdminSalonState, PublicSalonState } from './types/salon.ts';

type AppMode = 'client' | 'admin';

export default function App() {
  const [mode, setMode] = useState<AppMode>(() => (window.location.hash === '#admin' ? 'admin' : 'client'));
  const [publicState, setPublicState] = useState<PublicSalonState | null>(null);
  const [adminState, setAdminState] = useState<AdminSalonState | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadPublic = useCallback(async () => {
    try {
      const data = await api.getPublicState();
      setPublicState(data);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'No se pudo conectar con la base de datos del salón.');
    }
  }, []);

  const loadAdmin = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const data = await api.getAdminState();
      setAdminState(data);
    } catch {
      setStoredToken(null);
      setAdminEmail(null);
      setAdminState(null);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await loadPublic();
    if (getStoredToken()) {
      await loadAdmin();
    }
  }, [loadPublic, loadAdmin]);

  // Initial bootstrap + session verification
  useEffect(() => {
    let active = true;
    async function init() {
      await loadPublic();
      if (getStoredToken()) {
        try {
          const session = await api.checkSession();
          if (active && session.authenticated && session.email) {
            setAdminEmail(session.email);
            await loadAdmin();
          }
        } catch {
          setStoredToken(null);
        }
      }
      if (active) setLoading(false);
    }
    init();
    return () => {
      active = false;
    };
  }, [loadPublic, loadAdmin]);

  // Live SSE synchronization locally, with automatic polling fallback on serverless (Vercel)
  useEffect(() => {
    let pollTimer: number | null = null;
    let sseConnected = false;

    const startFallbackSync = () => {
      if (pollTimer !== null) return;
      pollTimer = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          refreshAll();
        }
      }, 20000);
    };

    const handleVisibilityOrFocus = () => {
      if (!sseConnected && document.visibilityState === 'visible') {
        refreshAll();
      }
    };

    const es = new EventSource('/api/events');
    es.onopen = () => {
      sseConnected = true;
    };
    es.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === 'sync') {
          refreshAll();
        }
      } catch {
        // ignore parse errors
      }
    };
    es.onerror = () => {
      sseConnected = false;
      es.close();
      startFallbackSync();
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      es.close();
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
      }
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [refreshAll]);

  function enterAdmin() {
    window.location.hash = 'admin';
    setMode('admin');
    window.scrollTo({ top: 0 });
  }

  function exitToClient() {
    window.location.hash = '';
    setMode('client');
    window.scrollTo({ top: 0 });
  }

  async function handleLoginSuccess(email: string) {
    setAdminEmail(email);
    await loadAdmin();
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setStoredToken(null);
    setAdminEmail(null);
    setAdminState(null);
  }

  if (loading && !publicState) {
    return (
      <div className="min-h-screen bg-[#F5F6FA] flex items-center justify-center">
        <p className="text-lg font-semibold text-[#232D42]">Cargando Atelier Lumière...</p>
      </div>
    );
  }

  if (loadError && !publicState) {
    return (
      <div className="min-h-screen bg-[#F5F6FA] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-xl font-bold text-[#232D42]">Error de conexión</p>
        <p className="text-sm text-[#8A92A6]">{loadError}</p>
        <button
          type="button"
          onClick={refreshAll}
          className="px-5 py-2.5 bg-[#3A57E8] text-white text-sm font-semibold rounded-md"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (mode === 'admin') {
    if (!adminEmail || !adminState) {
      return (
        <AdminLogin
          salonName={publicState?.settings.name || 'Atelier Lumière'}
          onSuccess={handleLoginSuccess}
          onBackToPortal={exitToClient}
        />
      );
    }
    return (
      <AdminPanel
        data={adminState}
        adminEmail={adminEmail}
        onRefresh={refreshAll}
        onLogout={handleLogout}
        onExitToPortal={exitToClient}
      />
    );
  }

  return publicState ? (
    <ClientPortal data={publicState} onRefresh={refreshAll} onEnterAdmin={enterAdmin} />
  ) : null;
}
