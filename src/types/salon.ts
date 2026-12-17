export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface DaySchedule {
  open: string;
  close: string;
  enabled: boolean;
}

export interface BusinessSettings {
  name: string;
  tagline: string;
  description: string;
  address: string;
  city: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  currencySymbol: string;
  hours: Record<DayKey, DaySchedule>;
}

export interface Service {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  durationMinutes: number;
  imageUrl: string;
  featured: boolean;
  enabled: boolean;
  createdAt: string;
}

export interface BlockedSlot {
  id: string;
  date: string; // YYYY-MM-DD
  startTime?: string; // HH:MM
  endTime?: string; // HH:MM
  fullDay: boolean;
  reason: string;
}

export type ProfessionalStatus = 'active' | 'inactive' | 'blocked';

export interface Professional {
  id: string;
  name: string;
  role: string;
  bio: string;
  specialties: string[];
  imageUrl: string;
  status: ProfessionalStatus;
  availableForBooking: boolean;
  serviceIds: string[];
  schedule: Record<DayKey, DaySchedule>;
  blockedSlots: BlockedSlot[];
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  order: number;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  description: string;
  price: number;
  stock: number;
  minStock: number;
  sku: string;
  imageUrl: string;
  featured: boolean;
  enabled: boolean;
  createdAt: string;
}

export type MovementType = 'in' | 'out';

export interface InventoryMovement {
  id: string;
  productId: string;
  productName: string;
  type: MovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  referenceCode?: string;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export type OrderStatus = 'pending' | 'confirmed' | 'cancelled';

export interface Order {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryNotes?: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export type ReservationStatus = 'pending' | 'confirmed' | 'cancelled';

export interface Reservation {
  id: string;
  code: string;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  durationMinutes: number;
  professionalId: string;
  professionalName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  endTime: string; // HH:MM
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  notes?: string;
  status: ReservationStatus;
  source: 'client' | 'admin';
  createdAt: string;
  updatedAt: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
  professionalId?: string;
  professionalName?: string;
  published: boolean;
  createdAt: string;
}

export interface PublicSalonState {
  settings: BusinessSettings;
  services: Service[];
  professionals: Professional[];
  categories: Category[];
  products: Product[];
  gallery: GalleryItem[];
}

export interface AdminSalonState {
  settings: BusinessSettings;
  services: Service[];
  professionals: Professional[];
  categories: Category[];
  products: Product[];
  inventoryMovements: InventoryMovement[];
  orders: Order[];
  reservations: Reservation[];
  gallery: GalleryItem[];
}

export interface AvailabilitySlot {
  time: string;
  available: boolean;
  reason?: string;
}

export interface AvailabilityResponse {
  date: string;
  professionalId: string;
  serviceId: string;
  durationMinutes: number;
  slots: AvailabilitySlot[];
  closedReason?: string;
}
