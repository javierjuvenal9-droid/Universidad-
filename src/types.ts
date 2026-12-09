export type ReportType = 'perdido' | 'encontrado';
export type ItemStatus = 'activo' | 'en_revision' | 'entregado';
export type ItemCategory =
  | 'electronica'
  | 'documentos'
  | 'mochilas'
  | 'libros'
  | 'accesorios'
  | 'otros';
export type ImageKey = 'none' | 'laptop' | 'headphones' | 'keys' | 'campus';
export type ClaimType = 'reclamo_propiedad' | 'aviso_hallazgo';
export type ClaimStatus = 'pendiente' | 'aprobada' | 'rechazada';

export interface LostFoundItem {
  id: string;
  folioCode: string;
  reportType: ReportType;
  status: ItemStatus;
  title: string;
  category: ItemCategory;
  building: string;
  locationDetail: string;
  eventDate: string;
  description: string;
  custodyPoint: string;
  imageKey: ImageKey;
  isPublic: boolean;
  reporterUid: string;
  reporterName: string;
  claimCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ItemClaim {
  id: string;
  itemId: string;
  itemTitle: string;
  itemReporterUid: string;
  claimType: ClaimType;
  claimantUid: string;
  claimantName: string;
  contactInfo: string;
  proofDetails: string;
  status: ClaimStatus;
  resolutionNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  faculty: string;
  role: 'estudiante' | 'admin';
}

// Validation limits synchronized verbatim with firebase-blueprint.json
export const VALIDATION_LIMITS = {
  FOLIO_MIN: 4,
  FOLIO_MAX: 24,
  FOLIO_PATTERN: /^[A-Z0-9\-]+$/,
  TITLE_MIN: 3,
  TITLE_MAX: 100,
  BUILDING_MIN: 2,
  BUILDING_MAX: 80,
  LOCATION_MIN: 2,
  LOCATION_MAX: 120,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  DESCRIPTION_MIN: 5,
  DESCRIPTION_MAX: 600,
  CUSTODY_MAX: 100,
  REPORTER_NAME_MAX: 80,
  CONTACT_MIN: 4,
  CONTACT_MAX: 120,
  PROOF_MIN: 8,
  PROOF_MAX: 500,
  RESOLUTION_MAX: 300,
} as const;

export const ADMIN_EMAIL = 'javierjuvenal9@gmail.com';

export const CATEGORY_OPTIONS: { value: ItemCategory; label: string }[] = [
  { value: 'electronica', label: 'Electrónica y dispositivos' },
  { value: 'documentos', label: 'Credenciales y llaves' },
  { value: 'mochilas', label: 'Mochilas y vestimenta' },
  { value: 'libros', label: 'Libros y apuntes' },
  { value: 'accesorios', label: 'Accesorios personales' },
  { value: 'otros', label: 'Otros objetos' },
];

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  electronica: 'Electrónica',
  documentos: 'Credenciales y llaves',
  mochilas: 'Mochilas y ropa',
  libros: 'Libros y apuntes',
  accesorios: 'Accesorios',
  otros: 'Otros',
};

export const STATUS_LABELS: Record<ItemStatus, string> = {
  activo: 'Vigente',
  en_revision: 'En verificación',
  entregado: 'Entregado',
};

export const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  perdido: 'Objeto perdido',
  encontrado: 'Objeto encontrado',
};

export const CAMPUS_BUILDINGS: string[] = [
  'Biblioteca Central',
  'Facultad de Ingeniería',
  'Edificio de Humanidades',
  'Facultad de Ciencias',
  'Cafetería Norte',
  'Auditorio Principal',
  'Polideportivo Universitario',
  'Laboratorios Generales',
  'Rectoría y Servicios Escolares',
];

export interface CustodyPointInfo {
  id: string;
  name: string;
  building: string;
  floor: string;
  hours: string;
  extension: string;
  notes: string;
}

export const CUSTODY_POINTS: CustodyPointInfo[] = [
  {
    id: 'biblio',
    name: 'Módulo de Custodia — Biblioteca Central',
    building: 'Biblioteca Central',
    floor: 'Planta baja, mostrador principal',
    hours: 'Lunes a viernes · 08:00 – 20:00 h',
    extension: 'Ext. 4120',
    notes: 'Recepción general de objetos electrónicos, credenciales, libros y mochilas de todo el campus.',
  },
  {
    id: 'ingenieria',
    name: 'Vigilancia Edificio A — Ingeniería',
    building: 'Facultad de Ingeniería',
    floor: 'Vestíbulo de acceso sur',
    hours: 'Lunes a sábado · 07:00 – 21:00 h',
    extension: 'Ext. 3305',
    notes: 'Resguardo temporal de calculadoras, cargadores, llaves y material de laboratorio.',
  },
  {
    id: 'servicios',
    name: 'Oficina de Atención Estudiantil',
    building: 'Rectoría y Servicios Escolares',
    floor: 'Primer nivel, ventanilla 3',
    hours: 'Lunes a viernes · 09:00 – 17:30 h',
    extension: 'Ext. 1044',
    notes: 'Custodia prioritaria de credenciales universitarias, identificaciones oficiales y tarjetas bancarias.',
  },
  {
    id: 'deportes',
    name: 'Caseta Polideportivo',
    building: 'Polideportivo Universitario',
    floor: 'Recepción de vestidores',
    hours: 'Lunes a sábado · 07:30 – 20:30 h',
    extension: 'Ext. 5218',
    notes: 'Resguardo de termos, mochilas deportivas, prendas y accesorios hallados en canchas.',
  },
];

export const ITEM_IMAGE_ASSETS: Record<Exclude<ImageKey, 'none'>, { src: string; label: string; alt: string }> = {
  laptop: {
    src: '/src/assets/images/item_laptop_backpack_1796850759628.jpg',
    label: 'Mochila y termo térmico',
    alt: 'Mochila universitaria gris carbón junto a termo metálico sobre escritorio claro',
  },
  headphones: {
    src: '/src/assets/images/item_headphones_notebook_1796850758840.jpg',
    label: 'Audífonos y libreta',
    alt: 'Audífonos inalámbricos negros junto a libreta académica azul marino y pluma metálica',
  },
  keys: {
    src: '/src/assets/images/item_keys_lanyard_1796850759936.jpg',
    label: 'Llaves y portatarjetas',
    alt: 'Cordón universitario azul marino con llaves metálicas y tarjetero de piel',
  },
  campus: {
    src: '/src/assets/images/campus_library_desk_1796850759192.jpg',
    label: 'Módulo Biblioteca Central',
    alt: 'Mostrador de recepción y casilleros de madera en la Biblioteca Central universitaria',
  },
};
