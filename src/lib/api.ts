import type {
  AdminSalonState,
  AvailabilityResponse,
  BusinessSettings,
  Category,
  GalleryItem,
  Order,
  Product,
  Professional,
  PublicSalonState,
  Reservation,
  Service,
} from '../types/salon.ts';

const TOKEN_KEY = 'atelier_admin_token';

export function getStoredToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function requestJson<T>(url: string, options: RequestInit = {}, auth = false): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Error ${res.status}`);
  }
  return data as T;
}

export const api = {
  // Public
  getPublicState: () => requestJson<PublicSalonState>('/api/public/state'),
  getAvailability: (params: {
    professionalId: string;
    date: string;
    serviceId: string;
    excludeReservationId?: string;
    admin?: boolean;
  }) => {
    const q = new URLSearchParams({
      professionalId: params.professionalId,
      date: params.date,
      serviceId: params.serviceId,
    });
    if (params.excludeReservationId) q.set('excludeReservationId', params.excludeReservationId);
    if (params.admin) q.set('admin', 'true');
    return requestJson<AvailabilityResponse>(`/api/availability?${q.toString()}`);
  },
  createOrder: (payload: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    deliveryNotes?: string;
    items: { productId: string; quantity: number }[];
  }) => requestJson<Order>('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  createReservation: (payload: {
    serviceId: string;
    professionalId: string;
    date: string;
    time: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    notes?: string;
  }) => requestJson<Reservation>('/api/reservations', { method: 'POST', body: JSON.stringify(payload) }),

  // Auth
  login: (email: string, password: string) =>
    requestJson<{ token: string; email: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, true),
  checkSession: () => requestJson<{ authenticated: boolean; email?: string }>('/api/auth/session', {}, true),

  // Admin
  getAdminState: () => requestJson<AdminSalonState>('/api/admin/state', {}, true),
  uploadImage: (dataUrl: string, fileName: string) =>
    requestJson<{ url: string }>('/api/admin/upload', { method: 'POST', body: JSON.stringify({ dataUrl, fileName }) }, true),
  updateSettings: (settings: BusinessSettings) =>
    requestJson<BusinessSettings>('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settings) }, true),

  createService: (payload: Partial<Service>) =>
    requestJson<Service>('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) }, true),
  updateService: (id: string, payload: Partial<Service>) =>
    requestJson<Service>(`/api/admin/services/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, true),
  deleteService: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/services/${id}`, { method: 'DELETE' }, true),

  createCategory: (payload: Partial<Category>) =>
    requestJson<Category>('/api/admin/categories', { method: 'POST', body: JSON.stringify(payload) }, true),
  updateCategory: (id: string, payload: Partial<Category>) =>
    requestJson<Category>(`/api/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, true),
  deleteCategory: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/categories/${id}`, { method: 'DELETE' }, true),

  createProduct: (payload: Partial<Product>) =>
    requestJson<Product>('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) }, true),
  updateProduct: (id: string, payload: Partial<Product>) =>
    requestJson<Product>(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, true),
  deleteProduct: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/products/${id}`, { method: 'DELETE' }, true),

  addInventoryMovement: (payload: { productId: string; type: 'in' | 'out'; quantity: number; reason: string }) =>
    requestJson<{ product: Product }>('/api/admin/inventory/movement', { method: 'POST', body: JSON.stringify(payload) }, true),

  createProfessional: (payload: Partial<Professional>) =>
    requestJson<Professional>('/api/admin/professionals', { method: 'POST', body: JSON.stringify(payload) }, true),
  updateProfessional: (id: string, payload: Partial<Professional>) =>
    requestJson<Professional>(`/api/admin/professionals/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, true),
  addBlockedSlot: (
    professionalId: string,
    payload: { date: string; fullDay: boolean; startTime?: string; endTime?: string; reason: string }
  ) =>
    requestJson<Professional>(
      `/api/admin/professionals/${professionalId}/blocks`,
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),
  removeBlockedSlot: (professionalId: string, blockId: string) =>
    requestJson<Professional>(`/api/admin/professionals/${professionalId}/blocks/${blockId}`, { method: 'DELETE' }, true),

  updateOrder: (id: string, payload: Partial<Order>) =>
    requestJson<Order>(`/api/admin/orders/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, true),

  createAdminReservation: (payload: Partial<Reservation>) =>
    requestJson<Reservation>('/api/admin/reservations', { method: 'POST', body: JSON.stringify(payload) }, true),
  updateReservation: (id: string, payload: Partial<Reservation>) =>
    requestJson<Reservation>(`/api/admin/reservations/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, true),

  createGalleryItem: (payload: Partial<GalleryItem>) =>
    requestJson<GalleryItem>('/api/admin/gallery', { method: 'POST', body: JSON.stringify(payload) }, true),
  updateGalleryItem: (id: string, payload: Partial<GalleryItem>) =>
    requestJson<GalleryItem>(`/api/admin/gallery/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, true),
  deleteGalleryItem: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/gallery/${id}`, { method: 'DELETE' }, true),
};
