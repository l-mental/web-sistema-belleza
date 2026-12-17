import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  AdminSalonState,
  AvailabilityResponse,
  AvailabilitySlot,
  Category,
  DayKey,
  DaySchedule,
  GalleryItem,
  InventoryMovement,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Professional,
  PublicSalonState,
  Reservation,
  ReservationStatus,
  Service,
} from './src/types/salon.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'salon-db.json');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@atelierlumiere.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Lumiere2026!';

interface DatabaseSchema extends AdminSalonState {
  counters: {
    order: number;
    reservation: number;
  };
}

const DEFAULT_HOURS: Record<DayKey, DaySchedule> = {
  mon: { open: '09:30', close: '20:00', enabled: true },
  tue: { open: '09:30', close: '20:00', enabled: true },
  wed: { open: '09:30', close: '20:00', enabled: true },
  thu: { open: '09:30', close: '20:30', enabled: true },
  fri: { open: '09:30', close: '20:30', enabled: true },
  sat: { open: '09:00', close: '19:00', enabled: true },
  sun: { open: '10:00', close: '15:00', enabled: false },
};

function getDayKey(dateStr: string): DayKey {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const keys: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return keys[dt.getDay()];
}

function toMinutes(timeStr: string): number {
  const [hh, mm] = timeStr.split(':').map(Number);
  return (hh || 0) * 60 + (mm || 0);
}

function fromMinutes(totalMins: number): string {
  const hh = Math.floor(totalMins / 60);
  const mm = totalMins % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysISO(baseDate: string, days: number): string {
  const [y, m, d] = baseDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function createInitialSeed(): DatabaseSchema {
  const nowIso = new Date().toISOString();
  const tomorrow = addDaysISO(todayISO(), 1);
  const dayAfter = addDaysISO(todayISO(), 2);

  const services: Service[] = [
    {
      id: 'srv-balayage',
      name: 'Balayage Dimensional & Gloss',
      category: 'Colorimetría',
      description: 'Técnica a mano alzada para iluminaciones orgánicas sin marcas de crecimiento, acompañada de baño de brillo ácido y sellado térmico.',
      price: 280,
      durationMinutes: 150,
      imageUrl: '/src/assets/images/service_balayage_hair_1797468633822.jpg',
      featured: true,
      enabled: true,
      createdAt: nowIso,
    },
    {
      id: 'srv-corte-autor',
      name: 'Corte de Autor & Brushing',
      category: 'Estilismo',
      description: 'Diagnóstico morfológico de rostro, lavado sensorial con aceites esenciales, corte personalizado y estilizado con ondas suaves.',
      price: 95,
      durationMinutes: 60,
      imageUrl: '/src/assets/images/hero_salon_interior_1797468632305.jpg',
      featured: true,
      enabled: true,
      createdAt: nowIso,
    },
    {
      id: 'srv-facial-botanico',
      name: 'Ritual Facial Botánico Luminoso',
      category: 'Estética & Spa',
      description: 'Limpieza profunda ultrasónica, exfoliación enzimática suave, drenaje linfático manual y mascarilla calmante de caléndula.',
      price: 165,
      durationMinutes: 75,
      imageUrl: '/src/assets/images/service_facial_spa_1797468634457.jpg',
      featured: true,
      enabled: true,
      createdAt: nowIso,
    },
    {
      id: 'srv-hidratacion-seda',
      name: 'Terapia Capilar Seda & Keratina',
      category: 'Tratamientos',
      description: 'Infusión reconstructiva de aminoácidos y proteínas vegetales para devolver elasticidad, suavidad y control de frizz inmediato.',
      price: 140,
      durationMinutes: 60,
      imageUrl: '',
      featured: false,
      enabled: true,
      createdAt: nowIso,
    },
    {
      id: 'srv-manicure-spa',
      name: 'Manicure Spa & Esmaltado Gel',
      category: 'Manicure',
      description: 'Cuidado integral de cutículas, exfoliación con sales minerales, hidratación con manteca de karité y esmaltado semipermanente.',
      price: 75,
      durationMinutes: 60,
      imageUrl: '',
      featured: false,
      enabled: true,
      createdAt: nowIso,
    },
  ];

  const professionals: Professional[] = [
    {
      id: 'pro-camila',
      name: 'Camila Mendoza',
      role: 'Directora Creativa & Colorista Master',
      bio: 'Especialista en balayage dimensional y correcciones de color de alta precisión con 11 años de trayectoria en diseño capilar.',
      specialties: ['Balayage', 'Colorimetría', 'Corte de Autor'],
      imageUrl: '/src/assets/images/stylist_portrait_lead_1797468634139.jpg',
      status: 'active',
      availableForBooking: true,
      serviceIds: ['srv-balayage', 'srv-corte-autor', 'srv-hidratacion-seda'],
      schedule: { ...DEFAULT_HOURS },
      blockedSlots: [],
      createdAt: nowIso,
    },
    {
      id: 'pro-valeria',
      name: 'Valeria Paredes',
      role: 'Esteticista Facial & Terapeuta Spa',
      bio: 'Cosmetóloga certificada enfocada en protocolos no invasivos de luminosidad dérmica, masaje facial escultor y cuidado botánico.',
      specialties: ['Facial Botánico', 'Drenaje Linfático', 'Manicure Spa'],
      imageUrl: '/src/assets/images/service_facial_spa_1797468634457.jpg',
      status: 'active',
      availableForBooking: true,
      serviceIds: ['srv-facial-botanico', 'srv-manicure-spa'],
      schedule: { ...DEFAULT_HOURS },
      blockedSlots: [],
      createdAt: nowIso,
    },
    {
      id: 'pro-mateo',
      name: 'Mateo Salgado',
      role: 'Estilista Senior & Tricólogo',
      bio: 'Experto en arquitectura de corte femenino y masculino, recuperación de fibra capilar y rituales de keratina orgánica.',
      specialties: ['Corte de Autor', 'Terapia Capilar', 'Styling Editorial'],
      imageUrl: '',
      status: 'active',
      availableForBooking: true,
      serviceIds: ['srv-corte-autor', 'srv-hidratacion-seda', 'srv-balayage'],
      schedule: {
        ...DEFAULT_HOURS,
        mon: { open: '11:00', close: '20:00', enabled: true },
      },
      blockedSlots: [],
      createdAt: nowIso,
    },
  ];

  const categories: Category[] = [
    { id: 'cat-capilar', name: 'Cuidado Capilar', description: 'Elixires, mascarillas y shampoos sin sulfatos.', enabled: true, order: 1 },
    { id: 'cat-facial', name: 'Skincare Botánico', description: 'Sérums y tónicos faciales de origen natural.', enabled: true, order: 2 },
    { id: 'cat-styling', name: 'Finalizadores & Brillo', description: 'Protectores térmicos y aceites de acabado sedoso.', enabled: true, order: 3 },
  ];

  const products: Product[] = [
    {
      id: 'prd-elixir-ambar',
      name: 'Elixir Botánico Ámbar 50ml',
      categoryId: 'cat-capilar',
      description: 'Aceite ligero prensado en frío con argán marroquí, camelia blanca y vitamina E para sellar puntas y aportar brillo espejo.',
      price: 118,
      stock: 14,
      minStock: 4,
      sku: 'LUM-CAP-001',
      imageUrl: '/src/assets/images/product_botanical_serum_1797468633247.jpg',
      featured: true,
      enabled: true,
      createdAt: nowIso,
    },
    {
      id: 'prd-mascarilla-seda',
      name: 'Mascarilla Restauradora de Seda 250g',
      categoryId: 'cat-capilar',
      description: 'Tratamiento intensivo semanal con keratina hidrolizada y manteca de murumuru para cabello teñido o sensibilizado.',
      price: 135,
      stock: 9,
      minStock: 3,
      sku: 'LUM-CAP-002',
      imageUrl: '/src/assets/images/product_silk_mask_1797468634587.jpg',
      featured: true,
      enabled: true,
      createdAt: nowIso,
    },
    {
      id: 'prd-serum-luminoso',
      name: 'Sérum Facial Niacinamida & Rosa',
      categoryId: 'cat-facial',
      description: 'Fórmula equilibrante de rápida absorción que unifica el tono, calma rojeces e hidrata profundamente sin sensación grasa.',
      price: 148,
      stock: 3,
      minStock: 4,
      sku: 'LUM-FAC-003',
      imageUrl: '/src/assets/images/product_botanical_serum_1797468633247.jpg',
      featured: true,
      enabled: true,
      createdAt: nowIso,
    },
    {
      id: 'prd-bruma-termica',
      name: 'Bruma Protectora Térmica 150ml',
      categoryId: 'cat-styling',
      description: 'Escudo invisible hasta 230°C enriquecido con extracto de bambú y pantenol para brushing y herramientas de calor.',
      price: 89,
      stock: 0,
      minStock: 3,
      sku: 'LUM-STY-004',
      imageUrl: '',
      featured: false,
      enabled: true,
      createdAt: nowIso,
    },
  ];

  const inventoryMovements: InventoryMovement[] = [
    {
      id: 'mov-init-1',
      productId: 'prd-elixir-ambar',
      productName: 'Elixir Botánico Ámbar 50ml',
      type: 'in',
      quantity: 15,
      previousStock: 0,
      newStock: 15,
      reason: 'Stock inicial de apertura',
      createdAt: nowIso,
    },
    {
      id: 'mov-init-2',
      productId: 'prd-elixir-ambar',
      productName: 'Elixir Botánico Ámbar 50ml',
      type: 'out',
      quantity: 1,
      previousStock: 15,
      newStock: 14,
      reason: 'Venta confirmada',
      referenceCode: 'PED-2026-0001',
      createdAt: nowIso,
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord-0001',
      code: 'PED-2026-0001',
      customerName: 'Sofía Benavides',
      customerPhone: '+51 984 221 410',
      customerEmail: 'sofia.benavides@correo.com',
      deliveryNotes: 'Recojo en salón por la tarde',
      items: [
        {
          productId: 'prd-elixir-ambar',
          productName: 'Elixir Botánico Ámbar 50ml',
          unitPrice: 118,
          quantity: 1,
          subtotal: 118,
        },
      ],
      total: 118,
      status: 'confirmed',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ord-0002',
      code: 'PED-2026-0002',
      customerName: 'Lucía Fernández',
      customerPhone: '+51 971 504 889',
      deliveryNotes: 'Envío a Miraflores, coordinar horario',
      items: [
        {
          productId: 'prd-mascarilla-seda',
          productName: 'Mascarilla Restauradora de Seda 250g',
          unitPrice: 135,
          quantity: 1,
          subtotal: 135,
        },
      ],
      total: 135,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const reservations: Reservation[] = [
    {
      id: 'res-0001',
      code: 'RES-2026-0001',
      serviceId: 'srv-balayage',
      serviceName: 'Balayage Dimensional & Gloss',
      servicePrice: 280,
      durationMinutes: 150,
      professionalId: 'pro-camila',
      professionalName: 'Camila Mendoza',
      date: tomorrow,
      time: '10:00',
      endTime: '12:30',
      customerName: 'Mariana Quispe',
      customerPhone: '+51 992 103 440',
      notes: 'Cabello virgen, busca tonos miel cálidos',
      status: 'confirmed',
      source: 'client',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'res-0002',
      code: 'RES-2026-0002',
      serviceId: 'srv-facial-botanico',
      serviceName: 'Ritual Facial Botánico Luminoso',
      servicePrice: 165,
      durationMinutes: 75,
      professionalId: 'pro-valeria',
      professionalName: 'Valeria Paredes',
      date: dayAfter,
      time: '15:00',
      endTime: '16:15',
      customerName: 'Andrea Morales',
      customerPhone: '+51 965 318 902',
      notes: 'Piel sensible, primera visita',
      status: 'pending',
      source: 'client',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const gallery: GalleryItem[] = [
    {
      id: 'gal-1',
      title: 'Balayage Caramelo Orgánico',
      category: 'Colorimetría',
      description: 'Iluminación progresiva con transición imperceptible y ondas suaves hidratadas.',
      imageUrl: '/src/assets/images/service_balayage_hair_1797468633822.jpg',
      professionalId: 'pro-camila',
      professionalName: 'Camila Mendoza',
      published: true,
      createdAt: nowIso,
    },
    {
      id: 'gal-2',
      title: 'Suite Privada de Ritual Facial',
      category: 'Estética & Spa',
      description: 'Ambiente sensorial preparado con aceites botánicos prensados en frío y lino natural.',
      imageUrl: '/src/assets/images/service_facial_spa_1797468634457.jpg',
      professionalId: 'pro-valeria',
      professionalName: 'Valeria Paredes',
      published: true,
      createdAt: nowIso,
    },
    {
      id: 'gal-3',
      title: 'Arquitectura del Salón',
      category: 'Espacio',
      description: 'Estaciones de travertino natural y luz de mañana diseñadas para una experiencia serena.',
      imageUrl: '/src/assets/images/hero_salon_interior_1797468632305.jpg',
      professionalId: 'pro-camila',
      professionalName: 'Camila Mendoza',
      published: true,
      createdAt: nowIso,
    },
    {
      id: 'gal-4',
      title: 'Dirección Creativa & Color',
      category: 'Equipo',
      description: 'Diagnóstico personalizado previo a cada servicio de transformación capilar.',
      imageUrl: '/src/assets/images/stylist_portrait_lead_1797468634139.jpg',
      professionalId: 'pro-camila',
      professionalName: 'Camila Mendoza',
      published: true,
      createdAt: nowIso,
    },
  ];

  return {
    settings: {
      name: 'Atelier Lumière',
      tagline: 'Alta Peluquería, Colorimetría Botánica & Spa Facial',
      description:
        'Un refugio contemporáneo dedicado al bienestar capilar y dérmico. Trabajamos con fórmulas limpias, diagnóstico personalizado y técnicas de precisión.',
      address: 'Av. Conquistadores 485, Piso 2',
      city: 'San Isidro, Lima',
      phone: '+51 1 422 8890',
      whatsapp: '51987654321',
      email: 'citas@atelierlumiere.com',
      instagram: '@atelierlumiere.salon',
      currencySymbol: 'S/',
      hours: { ...DEFAULT_HOURS },
    },
    services,
    professionals,
    categories,
    products,
    inventoryMovements,
    orders,
    reservations,
    gallery,
    counters: {
      order: 2,
      reservation: 2,
    },
  };
}

function ensureStorage(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw) as DatabaseSchema;
  } catch {
    const seed = createInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

let db: DatabaseSchema = ensureStorage();

function persistDb(): void {
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

// SSE clients for real-time synchronization between Admin and Client portals
const sseClients = new Set<Response>();
function broadcastSync(source: string): void {
  const payload = JSON.stringify({ type: 'sync', source, timestamp: Date.now() });
  for (const client of sseClients) {
    try {
      client.write(`data: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

// Session store for Admin Authentication
const activeSessions = new Map<string, { email: string; createdAt: number }>();

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token || !activeSessions.has(token)) {
    res.status(401).json({ error: 'Sesión administrativa no válida o expirada.' });
    return;
  }
  next();
}

function computeAvailability(
  professionalId: string,
  date: string,
  serviceId: string,
  excludeReservationId?: string,
  ignoreBookingToggle = false
): AvailabilityResponse {
  const service = db.services.find((s) => s.id === serviceId);
  const professional = db.professionals.find((p) => p.id === professionalId);
  const durationMinutes = service?.durationMinutes || 60;

  if (!service || !service.enabled) {
    return { date, professionalId, serviceId, durationMinutes, slots: [], closedReason: 'El servicio seleccionado no está disponible.' };
  }
  if (!professional) {
    return { date, professionalId, serviceId, durationMinutes, slots: [], closedReason: 'Profesional no encontrado.' };
  }
  if (professional.status !== 'active') {
    return {
      date,
      professionalId,
      serviceId,
      durationMinutes,
      slots: [],
      closedReason: 'El profesional no se encuentra habilitado actualmente.',
    };
  }
  if (!ignoreBookingToggle && !professional.availableForBooking) {
    return {
      date,
      professionalId,
      serviceId,
      durationMinutes,
      slots: [],
      closedReason: 'Este profesional no admite reservas en línea en este momento.',
    };
  }
  if (professional.serviceIds.length > 0 && !professional.serviceIds.includes(service.id)) {
    return {
      date,
      professionalId,
      serviceId,
      durationMinutes,
      slots: [],
      closedReason: 'El profesional seleccionado no realiza este servicio.',
    };
  }

  const dayKey = getDayKey(date);
  const salonDay = db.settings.hours[dayKey];
  const proDay = professional.schedule[dayKey];

  if (!salonDay?.enabled) {
    return { date, professionalId, serviceId, durationMinutes, slots: [], closedReason: 'El salón permanece cerrado en esta fecha.' };
  }
  if (!proDay?.enabled) {
    return { date, professionalId, serviceId, durationMinutes, slots: [], closedReason: 'El profesional no atiende este día de la semana.' };
  }

  const fullDayBlock = professional.blockedSlots.find((b) => b.date === date && b.fullDay);
  if (fullDayBlock) {
    return {
      date,
      professionalId,
      serviceId,
      durationMinutes,
      slots: [],
      closedReason: `Fecha bloqueada: ${fullDayBlock.reason || 'Día no disponible'}`,
    };
  }

  const windowStart = Math.max(toMinutes(salonDay.open), toMinutes(proDay.open));
  const windowEnd = Math.min(toMinutes(salonDay.close), toMinutes(proDay.close));

  if (windowEnd - windowStart < durationMinutes) {
    return { date, professionalId, serviceId, durationMinutes, slots: [], closedReason: 'No hay bloque horario suficiente en esta fecha.' };
  }

  const dayReservations = db.reservations.filter(
    (r) =>
      r.professionalId === professionalId &&
      r.date === date &&
      r.status !== 'cancelled' &&
      r.id !== excludeReservationId
  );

  const partialBlocks = professional.blockedSlots.filter((b) => b.date === date && !b.fullDay && b.startTime && b.endTime);

  const now = new Date();
  const isToday = date === todayISO();
  const currentMins = now.getHours() * 60 + now.getMinutes() + 15;

  const slots: AvailabilitySlot[] = [];
  for (let start = windowStart; start + durationMinutes <= windowEnd; start += 30) {
    const end = start + durationMinutes;
    const timeStr = fromMinutes(start);

    if (isToday && start < currentMins) {
      slots.push({ time: timeStr, available: false, reason: 'Horario pasado' });
      continue;
    }

    const blockedHit = partialBlocks.find((b) => {
      const bStart = toMinutes(b.startTime!);
      const bEnd = toMinutes(b.endTime!);
      return start < bEnd && end > bStart;
    });

    if (blockedHit) {
      slots.push({ time: timeStr, available: false, reason: blockedHit.reason || 'Bloqueado' });
      continue;
    }

    const reservationHit = dayReservations.find((r) => {
      const rStart = toMinutes(r.time);
      const rEnd = toMinutes(r.endTime);
      return start < rEnd && end > rStart;
    });

    if (reservationHit) {
      slots.push({ time: timeStr, available: false, reason: 'Reservado' });
      continue;
    }

    slots.push({ time: timeStr, available: true });
  }

  return { date, professionalId, serviceId, durationMinutes, slots };
}

function getPublicState(): PublicSalonState {
  return {
    settings: db.settings,
    services: db.services.filter((s) => s.enabled),
    professionals: db.professionals.filter((p) => p.status === 'active'),
    categories: db.categories.filter((c) => c.enabled).sort((a, b) => a.order - b.order),
    products: db.products.filter((p) => p.enabled),
    gallery: db.gallery.filter((g) => g.published),
  };
}

function getAdminState(): AdminSalonState {
  return {
    settings: db.settings,
    services: db.services,
    professionals: db.professionals,
    categories: [...db.categories].sort((a, b) => a.order - b.order),
    products: db.products,
    inventoryMovements: [...db.inventoryMovements].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    orders: [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    reservations: [...db.reservations].sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      return dateCmp !== 0 ? dateCmp : b.time.localeCompare(a.time);
    }),
    gallery: [...db.gallery].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

function nextOrderCode(): string {
  db.counters.order += 1;
  const year = new Date().getFullYear();
  return `PED-${year}-${String(db.counters.order).padStart(4, '0')}`;
}

function nextReservationCode(): string {
  db.counters.reservation += 1;
  const year = new Date().getFullYear();
  return `RES-${year}-${String(db.counters.reservation).padStart(4, '0')}`;
}

function applyOrderStockTransition(order: Order, prevStatus: OrderStatus, nextStatus: OrderStatus): { ok: true } | { ok: false; error: string } {
  if (prevStatus !== 'confirmed' && nextStatus === 'confirmed') {
    // Validate stock first
    for (const item of order.items) {
      const product = db.products.find((p) => p.id === item.productId);
      if (!product) {
        return { ok: false, error: `El producto "${item.productName}" ya no existe.` };
      }
      if (product.stock < item.quantity) {
        return {
          ok: false,
          error: `Stock insuficiente para "${product.name}": disponible ${product.stock}, requerido ${item.quantity}.`,
        };
      }
    }
    const now = new Date().toISOString();
    for (const item of order.items) {
      const product = db.products.find((p) => p.id === item.productId)!;
      const previousStock = product.stock;
      product.stock -= item.quantity;
      db.inventoryMovements.unshift({
        id: `mov-${crypto.randomUUID().slice(0, 8)}`,
        productId: product.id,
        productName: product.name,
        type: 'out',
        quantity: item.quantity,
        previousStock,
        newStock: product.stock,
        reason: 'Confirmación de pedido',
        referenceCode: order.code,
        createdAt: now,
      });
    }
  } else if (prevStatus === 'confirmed' && nextStatus !== 'confirmed') {
    // Restore stock
    const now = new Date().toISOString();
    for (const item of order.items) {
      const product = db.products.find((p) => p.id === item.productId);
      if (product) {
        const previousStock = product.stock;
        product.stock += item.quantity;
        db.inventoryMovements.unshift({
          id: `mov-${crypto.randomUUID().slice(0, 8)}`,
          productId: product.id,
          productName: product.name,
          type: 'in',
          quantity: item.quantity,
          previousStock,
          newStock: product.stock,
          reason: nextStatus === 'cancelled' ? 'Cancelación de pedido confirmado' : 'Reversión de pedido a pendiente',
          referenceCode: order.code,
          createdAt: now,
        });
      }
    }
  }
  return { ok: true };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Serve uploaded images
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Real-time SSE endpoint
  app.get('/api/events', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: Date.now() })}\n\n`);
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  // Public state
  app.get('/api/public/state', (_req: Request, res: Response) => {
    res.json(getPublicState());
  });

  // Availability check
  app.get('/api/availability', (req: Request, res: Response) => {
    const professionalId = String(req.query.professionalId || '');
    const date = String(req.query.date || '');
    const serviceId = String(req.query.serviceId || '');
    const excludeReservationId = req.query.excludeReservationId ? String(req.query.excludeReservationId) : undefined;
    const ignoreBookingToggle = req.query.admin === 'true';

    if (!professionalId || !date || !serviceId) {
      res.status(400).json({ error: 'Faltan parámetros requeridos (professionalId, date, serviceId).' });
      return;
    }

    res.json(computeAvailability(professionalId, date, serviceId, excludeReservationId, ignoreBookingToggle));
  });

  // Public create order (WhatsApp solicitation, no online payment)
  app.post('/api/orders', (req: Request, res: Response) => {
    const { customerName, customerPhone, customerEmail, deliveryNotes, items } = req.body || {};
    if (!customerName || !String(customerName).trim() || !customerPhone || !String(customerPhone).trim()) {
      res.status(400).json({ error: 'Nombre completo y teléfono son obligatorios.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'El carrito de compra está vacío.' });
      return;
    }

    const orderItems: OrderItem[] = [];
    let total = 0;

    for (const rawItem of items) {
      const product = db.products.find((p) => p.id === rawItem.productId && p.enabled);
      const qty = Math.floor(Number(rawItem.quantity));
      if (!product) {
        res.status(400).json({ error: 'Uno de los productos seleccionados ya no está disponible.' });
        return;
      }
      if (!Number.isFinite(qty) || qty < 1) {
        res.status(400).json({ error: `Cantidad inválida para ${product.name}.` });
        return;
      }
      if (product.stock < qty) {
        res.status(409).json({
          error: `Existencias insuficientes para "${product.name}". Disponible: ${product.stock}.`,
        });
        return;
      }
      const subtotal = Number((product.price * qty).toFixed(2));
      total += subtotal;
      orderItems.push({
        productId: product.id,
        productName: product.name,
        unitPrice: product.price,
        quantity: qty,
        subtotal,
      });
    }

    const now = new Date().toISOString();
    const order: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      code: nextOrderCode(),
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      customerEmail: customerEmail ? String(customerEmail).trim() : undefined,
      deliveryNotes: deliveryNotes ? String(deliveryNotes).trim() : undefined,
      items: orderItems,
      total: Number(total.toFixed(2)),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(order);
    persistDb();
    broadcastSync('order-created');
    res.status(201).json(order);
  });

  // Public create reservation (prevents duplicate/overlapping slots)
  app.post('/api/reservations', (req: Request, res: Response) => {
    const { serviceId, professionalId, date, time, customerName, customerPhone, customerEmail, notes } = req.body || {};

    if (!serviceId || !professionalId || !date || !time || !customerName || !customerPhone) {
      res.status(400).json({ error: 'Complete todos los campos obligatorios de la reserva.' });
      return;
    }

    const availability = computeAvailability(String(professionalId), String(date), String(serviceId));
    const slot = availability.slots.find((s) => s.time === String(time));
    if (!slot || !slot.available) {
      res.status(409).json({
        error: slot?.reason
          ? `El horario ${time} no está disponible (${slot.reason}).`
          : availability.closedReason || 'El horario seleccionado ya no está disponible.',
      });
      return;
    }

    const service = db.services.find((s) => s.id === serviceId)!;
    const professional = db.professionals.find((p) => p.id === professionalId)!;
    const endTime = fromMinutes(toMinutes(String(time)) + service.durationMinutes);
    const now = new Date().toISOString();

    const reservation: Reservation = {
      id: `res-${crypto.randomUUID().slice(0, 8)}`,
      code: nextReservationCode(),
      serviceId: service.id,
      serviceName: service.name,
      servicePrice: service.price,
      durationMinutes: service.durationMinutes,
      professionalId: professional.id,
      professionalName: professional.name,
      date: String(date),
      time: String(time),
      endTime,
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      customerEmail: customerEmail ? String(customerEmail).trim() : undefined,
      notes: notes ? String(notes).trim() : undefined,
      status: 'pending',
      source: 'client',
      createdAt: now,
      updatedAt: now,
    };

    db.reservations.unshift(reservation);
    persistDb();
    broadcastSync('reservation-created');
    res.status(201).json(reservation);
  });

  // Auth routes
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body || {};
    if (String(email || '').trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() && String(password || '') === ADMIN_PASSWORD) {
      const token = crypto.randomBytes(32).toString('hex');
      activeSessions.set(token, { email: ADMIN_EMAIL, createdAt: Date.now() });
      res.json({ token, email: ADMIN_EMAIL });
      return;
    }
    res.status(401).json({ error: 'Credenciales incorrectas. Verifique su correo y contraseña.' });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractToken(req);
    if (token) {
      activeSessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/session', (req: Request, res: Response) => {
    const token = extractToken(req);
    if (token && activeSessions.has(token)) {
      res.json({ authenticated: true, email: activeSessions.get(token)!.email });
      return;
    }
    res.status(401).json({ authenticated: false });
  });

  // Protected Admin Routes
  app.get('/api/admin/state', requireAdmin, (_req: Request, res: Response) => {
    res.json(getAdminState());
  });

  // Upload image (base64 data URI -> /uploads/file)
  app.post('/api/admin/upload', requireAdmin, (req: Request, res: Response) => {
    const { dataUrl, fileName } = req.body || {};
    if (!dataUrl || typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Imagen no proporcionada.' });
      return;
    }
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
    if (!match) {
      res.status(400).json({ error: 'Formato inválido. Use PNG, JPG o WEBP.' });
      return;
    }
    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const safeName = String(fileName || 'upload')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 32);
    const outName = `${safeName}_${Date.now()}.${ext}`;
    const buffer = Buffer.from(match[2], 'base64');
    fs.writeFileSync(path.join(UPLOADS_DIR, outName), buffer);
    res.json({ url: `/uploads/${outName}` });
  });

  // Settings
  app.put('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
    const payload = req.body || {};
    db.settings = {
      ...db.settings,
      ...payload,
      whatsapp: String(payload.whatsapp ?? db.settings.whatsapp).replace(/\D/g, ''),
      hours: payload.hours || db.settings.hours,
    };
    persistDb();
    broadcastSync('settings-updated');
    res.json(db.settings);
  });

  // Services CRUD
  app.post('/api/admin/services', requireAdmin, (req: Request, res: Response) => {
    const { name, category, description, price, durationMinutes, imageUrl, featured, enabled } = req.body || {};
    if (!name || !category || Number(price) < 0 || Number(durationMinutes) < 15) {
      res.status(400).json({ error: 'Datos de servicio inválidos.' });
      return;
    }
    const service: Service = {
      id: `srv-${crypto.randomUUID().slice(0, 8)}`,
      name: String(name).trim(),
      category: String(category).trim(),
      description: String(description || '').trim(),
      price: Number(price),
      durationMinutes: Number(durationMinutes),
      imageUrl: String(imageUrl || '').trim(),
      featured: Boolean(featured),
      enabled: enabled !== false,
      createdAt: new Date().toISOString(),
    };
    db.services.unshift(service);
    persistDb();
    broadcastSync('service-created');
    res.status(201).json(service);
  });

  app.put('/api/admin/services/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = db.services.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Servicio no encontrado.' });
      return;
    }
    db.services[idx] = {
      ...db.services[idx],
      ...req.body,
      id: db.services[idx].id,
      price: req.body.price !== undefined ? Number(req.body.price) : db.services[idx].price,
      durationMinutes:
        req.body.durationMinutes !== undefined ? Number(req.body.durationMinutes) : db.services[idx].durationMinutes,
    };
    persistDb();
    broadcastSync('service-updated');
    res.json(db.services[idx]);
  });

  app.delete('/api/admin/services/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = db.services.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Servicio no encontrado.' });
      return;
    }
    db.services.splice(idx, 1);
    persistDb();
    broadcastSync('service-deleted');
    res.json({ ok: true });
  });

  // Categories CRUD
  app.post('/api/admin/categories', requireAdmin, (req: Request, res: Response) => {
    const { name, description, enabled, order } = req.body || {};
    if (!name || !String(name).trim()) {
      res.status(400).json({ error: 'El nombre de la categoría es obligatorio.' });
      return;
    }
    const category: Category = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      name: String(name).trim(),
      description: String(description || '').trim(),
      enabled: enabled !== false,
      order: Number.isFinite(Number(order)) ? Number(order) : db.categories.length + 1,
    };
    db.categories.push(category);
    persistDb();
    broadcastSync('category-created');
    res.status(201).json(category);
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = db.categories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Categoría no encontrada.' });
      return;
    }
    db.categories[idx] = { ...db.categories[idx], ...req.body, id: db.categories[idx].id };
    persistDb();
    broadcastSync('category-updated');
    res.json(db.categories[idx]);
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req: Request, res: Response) => {
    const inUse = db.products.some((p) => p.categoryId === req.params.id);
    if (inUse) {
      res.status(409).json({ error: 'No se puede eliminar una categoría con productos asignados. Inhabilítela o reasigne los productos.' });
      return;
    }
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    persistDb();
    broadcastSync('category-deleted');
    res.json({ ok: true });
  });

  // Products CRUD
  app.post('/api/admin/products', requireAdmin, (req: Request, res: Response) => {
    const { name, categoryId, description, price, stock, minStock, sku, imageUrl, featured, enabled } = req.body || {};
    if (!name || !categoryId || Number(price) < 0 || Number(stock) < 0) {
      res.status(400).json({ error: 'Datos de producto inválidos.' });
      return;
    }
    const now = new Date().toISOString();
    const initialStock = Math.max(0, Math.floor(Number(stock || 0)));
    const product: Product = {
      id: `prd-${crypto.randomUUID().slice(0, 8)}`,
      name: String(name).trim(),
      categoryId: String(categoryId),
      description: String(description || '').trim(),
      price: Number(price),
      stock: initialStock,
      minStock: Math.max(0, Math.floor(Number(minStock ?? 3))),
      sku: String(sku || `LUM-${Date.now().toString().slice(-4)}`).trim(),
      imageUrl: String(imageUrl || '').trim(),
      featured: Boolean(featured),
      enabled: enabled !== false,
      createdAt: now,
    };
    db.products.unshift(product);
    if (initialStock > 0) {
      db.inventoryMovements.unshift({
        id: `mov-${crypto.randomUUID().slice(0, 8)}`,
        productId: product.id,
        productName: product.name,
        type: 'in',
        quantity: initialStock,
        previousStock: 0,
        newStock: initialStock,
        reason: 'Alta inicial de producto',
        createdAt: now,
      });
    }
    persistDb();
    broadcastSync('product-created');
    res.status(201).json(product);
  });

  app.put('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Producto no encontrado.' });
      return;
    }
    db.products[idx] = {
      ...db.products[idx],
      ...req.body,
      id: db.products[idx].id,
      price: req.body.price !== undefined ? Number(req.body.price) : db.products[idx].price,
      stock: req.body.stock !== undefined ? Math.max(0, Math.floor(Number(req.body.stock))) : db.products[idx].stock,
      minStock: req.body.minStock !== undefined ? Math.max(0, Math.floor(Number(req.body.minStock))) : db.products[idx].minStock,
    };
    persistDb();
    broadcastSync('product-updated');
    res.json(db.products[idx]);
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    db.products = db.products.filter((p) => p.id !== req.params.id);
    persistDb();
    broadcastSync('product-deleted');
    res.json({ ok: true });
  });

  // Inventory movement (entry / exit)
  app.post('/api/admin/inventory/movement', requireAdmin, (req: Request, res: Response) => {
    const { productId, type, quantity, reason } = req.body || {};
    const qty = Math.floor(Number(quantity));
    if (!productId || (type !== 'in' && type !== 'out') || !Number.isFinite(qty) || qty < 1) {
      res.status(400).json({ error: 'Movimiento de inventario inválido.' });
      return;
    }
    const product = db.products.find((p) => p.id === productId);
    if (!product) {
      res.status(404).json({ error: 'Producto no encontrado.' });
      return;
    }
    if (type === 'out' && product.stock < qty) {
      res.status(409).json({ error: `No puede retirar ${qty} unidades; existencias actuales: ${product.stock}.` });
      return;
    }
    const previousStock = product.stock;
    product.stock = type === 'in' ? previousStock + qty : previousStock - qty;

    const movement: InventoryMovement = {
      id: `mov-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      productName: product.name,
      type,
      quantity: qty,
      previousStock,
      newStock: product.stock,
      reason: String(reason || (type === 'in' ? 'Reposición de stock' : 'Ajuste de salida')).trim(),
      createdAt: new Date().toISOString(),
    };
    db.inventoryMovements.unshift(movement);
    persistDb();
    broadcastSync('inventory-updated');
    res.status(201).json({ product, movement });
  });

  // Professionals CRUD + Blocked slots
  app.post('/api/admin/professionals', requireAdmin, (req: Request, res: Response) => {
    const { name, role, bio, specialties, imageUrl, status, availableForBooking, serviceIds, schedule } = req.body || {};
    if (!name || !role) {
      res.status(400).json({ error: 'Nombre y cargo del profesional son obligatorios.' });
      return;
    }
    const professional: Professional = {
      id: `pro-${crypto.randomUUID().slice(0, 8)}`,
      name: String(name).trim(),
      role: String(role).trim(),
      bio: String(bio || '').trim(),
      specialties: Array.isArray(specialties) ? specialties.map(String) : [],
      imageUrl: String(imageUrl || '').trim(),
      status: status || 'active',
      availableForBooking: availableForBooking !== false,
      serviceIds: Array.isArray(serviceIds) ? serviceIds.map(String) : [],
      schedule: schedule || { ...DEFAULT_HOURS },
      blockedSlots: [],
      createdAt: new Date().toISOString(),
    };
    db.professionals.unshift(professional);
    persistDb();
    broadcastSync('professional-created');
    res.status(201).json(professional);
  });

  app.put('/api/admin/professionals/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = db.professionals.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Profesional no encontrado.' });
      return;
    }
    db.professionals[idx] = {
      ...db.professionals[idx],
      ...req.body,
      id: db.professionals[idx].id,
    };
    persistDb();
    broadcastSync('professional-updated');
    res.json(db.professionals[idx]);
  });

  app.post('/api/admin/professionals/:id/blocks', requireAdmin, (req: Request, res: Response) => {
    const professional = db.professionals.find((p) => p.id === req.params.id);
    if (!professional) {
      res.status(404).json({ error: 'Profesional no encontrado.' });
      return;
    }
    const { date, fullDay, startTime, endTime, reason } = req.body || {};
    if (!date) {
      res.status(400).json({ error: 'La fecha del bloqueo es obligatoria.' });
      return;
    }
    if (!fullDay && (!startTime || !endTime || toMinutes(startTime) >= toMinutes(endTime))) {
      res.status(400).json({ error: 'El rango horario de bloqueo no es válido.' });
      return;
    }
    const block = {
      id: `blk-${crypto.randomUUID().slice(0, 8)}`,
      date: String(date),
      fullDay: Boolean(fullDay),
      startTime: fullDay ? undefined : String(startTime),
      endTime: fullDay ? undefined : String(endTime),
      reason: String(reason || 'No disponible').trim(),
    };
    professional.blockedSlots.push(block);
    persistDb();
    broadcastSync('professional-block-added');
    res.status(201).json(professional);
  });

  app.delete('/api/admin/professionals/:id/blocks/:blockId', requireAdmin, (req: Request, res: Response) => {
    const professional = db.professionals.find((p) => p.id === req.params.id);
    if (!professional) {
      res.status(404).json({ error: 'Profesional no encontrado.' });
      return;
    }
    professional.blockedSlots = professional.blockedSlots.filter((b) => b.id !== req.params.blockId);
    persistDb();
    broadcastSync('professional-block-removed');
    res.json(professional);
  });

  // Orders Management (Confirm -> deduct stock, Cancel -> restore if confirmed)
  app.put('/api/admin/orders/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = db.orders.findIndex((o) => o.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pedido no encontrado.' });
      return;
    }
    const existing = db.orders[idx];
    const nextStatus: OrderStatus = req.body.status || existing.status;

    const nextItems: OrderItem[] = Array.isArray(req.body.items) ? req.body.items : existing.items;
    const nextTotal = Number(nextItems.reduce((acc, it) => acc + it.unitPrice * it.quantity, 0).toFixed(2));

    const updatedOrder: Order = {
      ...existing,
      customerName: req.body.customerName !== undefined ? String(req.body.customerName).trim() : existing.customerName,
      customerPhone: req.body.customerPhone !== undefined ? String(req.body.customerPhone).trim() : existing.customerPhone,
      customerEmail: req.body.customerEmail !== undefined ? String(req.body.customerEmail).trim() : existing.customerEmail,
      deliveryNotes: req.body.deliveryNotes !== undefined ? String(req.body.deliveryNotes).trim() : existing.deliveryNotes,
      items: nextItems,
      total: nextTotal,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };

    const stockResult = applyOrderStockTransition(updatedOrder, existing.status, nextStatus);
    if (!stockResult.ok) {
      res.status(409).json({ error: stockResult.error });
      return;
    }

    db.orders[idx] = updatedOrder;
    persistDb();
    broadcastSync('order-updated');
    res.json(updatedOrder);
  });

  // Admin manual reservation creation
  app.post('/api/admin/reservations', requireAdmin, (req: Request, res: Response) => {
    const { serviceId, professionalId, date, time, customerName, customerPhone, customerEmail, notes, status } = req.body || {};
    if (!serviceId || !professionalId || !date || !time || !customerName || !customerPhone) {
      res.status(400).json({ error: 'Faltan datos obligatorios para registrar la reserva.' });
      return;
    }

    const reqStatus: ReservationStatus = status || 'confirmed';
    if (reqStatus !== 'cancelled') {
      const availability = computeAvailability(String(professionalId), String(date), String(serviceId), undefined, true);
      const slot = availability.slots.find((s) => s.time === String(time));
      if (!slot || !slot.available) {
        res.status(409).json({
          error: slot?.reason
            ? `Conflicto de horario en ${time} (${slot.reason}).`
            : availability.closedReason || 'El horario no está disponible.',
        });
        return;
      }
    }

    const service = db.services.find((s) => s.id === serviceId);
    const professional = db.professionals.find((p) => p.id === professionalId);
    if (!service || !professional) {
      res.status(404).json({ error: 'Servicio o profesional no encontrado.' });
      return;
    }

    const now = new Date().toISOString();
    const reservation: Reservation = {
      id: `res-${crypto.randomUUID().slice(0, 8)}`,
      code: nextReservationCode(),
      serviceId: service.id,
      serviceName: service.name,
      servicePrice: service.price,
      durationMinutes: service.durationMinutes,
      professionalId: professional.id,
      professionalName: professional.name,
      date: String(date),
      time: String(time),
      endTime: fromMinutes(toMinutes(String(time)) + service.durationMinutes),
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      customerEmail: customerEmail ? String(customerEmail).trim() : undefined,
      notes: notes ? String(notes).trim() : undefined,
      status: reqStatus,
      source: 'admin',
      createdAt: now,
      updatedAt: now,
    };

    db.reservations.unshift(reservation);
    persistDb();
    broadcastSync('reservation-created');
    res.status(201).json(reservation);
  });

  // Admin update reservation (confirm, cancel, reschedule with conflict check)
  app.put('/api/admin/reservations/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = db.reservations.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Reserva no encontrada.' });
      return;
    }
    const existing = db.reservations[idx];
    const nextServiceId = req.body.serviceId || existing.serviceId;
    const nextProfessionalId = req.body.professionalId || existing.professionalId;
    const nextDate = req.body.date || existing.date;
    const nextTime = req.body.time || existing.time;
    const nextStatus: ReservationStatus = req.body.status || existing.status;

    const service = db.services.find((s) => s.id === nextServiceId);
    const professional = db.professionals.find((p) => p.id === nextProfessionalId);
    const durationMinutes = service?.durationMinutes || existing.durationMinutes;

    const scheduleChanged =
      nextServiceId !== existing.serviceId ||
      nextProfessionalId !== existing.professionalId ||
      nextDate !== existing.date ||
      nextTime !== existing.time ||
      (existing.status === 'cancelled' && nextStatus !== 'cancelled');

    if (scheduleChanged && nextStatus !== 'cancelled') {
      const availability = computeAvailability(nextProfessionalId, nextDate, nextServiceId, existing.id, true);
      const slot = availability.slots.find((s) => s.time === nextTime);
      if (!slot || !slot.available) {
        res.status(409).json({
          error: slot?.reason
            ? `El horario ${nextTime} no está disponible (${slot.reason}).`
            : availability.closedReason || 'Conflicto de disponibilidad.',
        });
        return;
      }
    }

    const updated: Reservation = {
      ...existing,
      serviceId: nextServiceId,
      serviceName: service?.name || existing.serviceName,
      servicePrice: service?.price ?? existing.servicePrice,
      durationMinutes,
      professionalId: nextProfessionalId,
      professionalName: professional?.name || existing.professionalName,
      date: nextDate,
      time: nextTime,
      endTime: fromMinutes(toMinutes(nextTime) + durationMinutes),
      customerName: req.body.customerName !== undefined ? String(req.body.customerName).trim() : existing.customerName,
      customerPhone: req.body.customerPhone !== undefined ? String(req.body.customerPhone).trim() : existing.customerPhone,
      customerEmail: req.body.customerEmail !== undefined ? String(req.body.customerEmail).trim() : existing.customerEmail,
      notes: req.body.notes !== undefined ? String(req.body.notes).trim() : existing.notes,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };

    db.reservations[idx] = updated;
    persistDb();
    broadcastSync('reservation-updated');
    res.json(updated);
  });

  // Gallery CRUD
  app.post('/api/admin/gallery', requireAdmin, (req: Request, res: Response) => {
    const { title, category, description, imageUrl, professionalId, published } = req.body || {};
    if (!title || !imageUrl) {
      res.status(400).json({ error: 'Título e imagen son obligatorios.' });
      return;
    }
    const pro = professionalId ? db.professionals.find((p) => p.id === professionalId) : undefined;
    const item: GalleryItem = {
      id: `gal-${crypto.randomUUID().slice(0, 8)}`,
      title: String(title).trim(),
      category: String(category || 'Trabajos del Salón').trim(),
      description: String(description || '').trim(),
      imageUrl: String(imageUrl).trim(),
      professionalId: pro?.id,
      professionalName: pro?.name,
      published: published !== false,
      createdAt: new Date().toISOString(),
    };
    db.gallery.unshift(item);
    persistDb();
    broadcastSync('gallery-created');
    res.status(201).json(item);
  });

  app.put('/api/admin/gallery/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = db.gallery.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Elemento de galería no encontrado.' });
      return;
    }
    const proId = req.body.professionalId !== undefined ? req.body.professionalId : db.gallery[idx].professionalId;
    const pro = proId ? db.professionals.find((p) => p.id === proId) : undefined;
    db.gallery[idx] = {
      ...db.gallery[idx],
      ...req.body,
      id: db.gallery[idx].id,
      professionalId: pro?.id,
      professionalName: pro?.name,
    };
    persistDb();
    broadcastSync('gallery-updated');
    res.json(db.gallery[idx]);
  });

  app.delete('/api/admin/gallery/:id', requireAdmin, (req: Request, res: Response) => {
    db.gallery = db.gallery.filter((g) => g.id !== req.params.id);
    persistDb();
    broadcastSync('gallery-deleted');
    res.json({ ok: true });
  });

  // Frontend middleware or static dist
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Atelier Lumiere server running on http://localhost:${PORT}`);
  });
}

startServer();
