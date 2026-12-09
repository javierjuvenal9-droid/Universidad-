import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ClaimStatus,
  ClaimType,
  ImageKey,
  ItemCategory,
  ItemClaim,
  ItemStatus,
  LostFoundItem,
  ReportType,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '');
}

function makeFolioCode(): string {
  const num = Math.floor(100 + Math.random() * 899);
  const suffix = Math.random().toString(36).slice(2, 4).toUpperCase().replace(/[^A-Z0-9]/g, 'X');
  return `OBJ-26-${num}${suffix}`;
}

function clampText(text: string, maxLen: number): string {
  return text.trim().slice(0, maxLen);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: data.uid,
        displayName: data.displayName || user.displayName || 'Estudiante',
        email: data.email || user.email || '',
        faculty: data.faculty || 'Comunidad Universitaria',
        role: data.role === 'admin' ? 'admin' : 'estudiante',
      };
    }

    const displayName = clampText(user.displayName || user.email?.split('@')[0] || 'Estudiante', 80);
    const email = clampText(user.email || 'usuario@universidad.edu', 120);
    const profilePayload = {
      uid: user.uid,
      displayName,
      email,
      faculty: 'Comunidad Universitaria',
      role: 'estudiante' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, profilePayload);
    return {
      uid: user.uid,
      displayName,
      email,
      faculty: 'Comunidad Universitaria',
      role: 'estudiante',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribePublicItems(
  onItems: (items: LostFoundItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'items';
  const q = query(collection(db, path), where('isPublic', '==', true), limit(80));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: LostFoundItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          folioCode: String(d.folioCode || ''),
          reportType: (d.reportType === 'perdido' ? 'perdido' : 'encontrado') as ReportType,
          status: (['activo', 'en_revision', 'entregado'].includes(d.status) ? d.status : 'activo') as ItemStatus,
          title: String(d.title || ''),
          category: (d.category || 'otros') as ItemCategory,
          building: String(d.building || ''),
          locationDetail: String(d.locationDetail || ''),
          eventDate: String(d.eventDate || ''),
          description: String(d.description || ''),
          custodyPoint: String(d.custodyPoint || ''),
          imageKey: (['none', 'laptop', 'headphones', 'keys', 'campus'].includes(d.imageKey)
            ? d.imageKey
            : 'none') as ImageKey,
          isPublic: Boolean(d.isPublic),
          reporterUid: String(d.reporterUid || ''),
          reporterName: String(d.reporterName || ''),
          claimCount: typeof d.claimCount === 'number' ? d.claimCount : 0,
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        };
      });

      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onItems(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export interface CreateReportInput {
  reportType: ReportType;
  title: string;
  category: ItemCategory;
  building: string;
  locationDetail: string;
  eventDate: string;
  description: string;
  custodyPoint: string;
  imageKey: ImageKey;
}

export async function createReport(user: User, input: CreateReportInput): Promise<string> {
  const title = clampText(input.title, VALIDATION_LIMITS.TITLE_MAX);
  const building = clampText(input.building, VALIDATION_LIMITS.BUILDING_MAX);
  const locationDetail = clampText(input.locationDetail, VALIDATION_LIMITS.LOCATION_MAX);
  const description = clampText(input.description, VALIDATION_LIMITS.DESCRIPTION_MAX);
  const custodyPoint = clampText(
    input.reportType === 'encontrado' ? input.custodyPoint : '',
    VALIDATION_LIMITS.CUSTODY_MAX
  );
  const eventDate = input.eventDate.trim();
  const reporterName = clampText(
    user.displayName || user.email?.split('@')[0] || 'Usuario Campus',
    VALIDATION_LIMITS.REPORTER_NAME_MAX
  );

  if (title.length < VALIDATION_LIMITS.TITLE_MIN) {
    throw new Error('El título debe tener al menos 3 caracteres.');
  }
  if (locationDetail.length < VALIDATION_LIMITS.LOCATION_MIN) {
    throw new Error('Indica la ubicación específica dentro del edificio.');
  }
  if (description.length < VALIDATION_LIMITS.DESCRIPTION_MIN) {
    throw new Error('Agrega una descripción breve de al menos 5 caracteres.');
  }
  if (!VALIDATION_LIMITS.DATE_PATTERN.test(eventDate)) {
    throw new Error('La fecha debe tener formato AAAA-MM-DD.');
  }

  const itemId = makeSafeId('item');
  const folioCode = makeFolioCode();
  const path = `items/${itemId}`;

  try {
    await setDoc(doc(db, 'items', itemId), {
      folioCode,
      reportType: input.reportType,
      status: 'activo',
      title,
      category: input.category,
      building,
      locationDetail,
      eventDate,
      description,
      custodyPoint,
      imageKey: input.imageKey,
      isPublic: true,
      reporterUid: user.uid,
      reporterName,
      claimCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return itemId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface UpdateReportInput {
  title: string;
  category: ItemCategory;
  building: string;
  locationDetail: string;
  eventDate: string;
  description: string;
  custodyPoint: string;
  imageKey: ImageKey;
  status: ItemStatus;
}

export async function updateReport(itemId: string, input: UpdateReportInput): Promise<void> {
  const path = `items/${itemId}`;
  const title = clampText(input.title, VALIDATION_LIMITS.TITLE_MAX);
  const building = clampText(input.building, VALIDATION_LIMITS.BUILDING_MAX);
  const locationDetail = clampText(input.locationDetail, VALIDATION_LIMITS.LOCATION_MAX);
  const description = clampText(input.description, VALIDATION_LIMITS.DESCRIPTION_MAX);
  const custodyPoint = clampText(input.custodyPoint, VALIDATION_LIMITS.CUSTODY_MAX);

  try {
    await updateDoc(doc(db, 'items', itemId), {
      title,
      category: input.category,
      building,
      locationDetail,
      eventDate: input.eventDate.trim(),
      description,
      custodyPoint,
      imageKey: input.imageKey,
      status: input.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReport(itemId: string): Promise<void> {
  const path = `items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadItemClaims(
  item: LostFoundItem,
  uid: string,
  isAdmin: boolean
): Promise<ItemClaim[]> {
  const path = `items/${item.id}/claims`;
  const isOwnerOrAdmin = item.reporterUid === uid || isAdmin;

  try {
    const q = isOwnerOrAdmin
      ? query(collection(db, 'items', item.id, 'claims'), limit(30))
      : query(
          collection(db, 'items', item.id, 'claims'),
          where('claimantUid', '==', uid),
          limit(10)
        );
    const snap = await getDocs(q);
    const claims: ItemClaim[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        itemId: String(d.itemId || item.id),
        itemTitle: String(d.itemTitle || item.title),
        itemReporterUid: String(d.itemReporterUid || item.reporterUid),
        claimType: (d.claimType === 'aviso_hallazgo' ? 'aviso_hallazgo' : 'reclamo_propiedad') as ClaimType,
        claimantUid: String(d.claimantUid || ''),
        claimantName: String(d.claimantName || ''),
        contactInfo: String(d.contactInfo || ''),
        proofDetails: String(d.proofDetails || ''),
        status: (['pendiente', 'aprobada', 'rechazada'].includes(d.status) ? d.status : 'pendiente') as ClaimStatus,
        resolutionNote: String(d.resolutionNote || ''),
        createdAtMs: toMillis(d.createdAt),
        updatedAtMs: toMillis(d.updatedAt),
      };
    });
    claims.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return claims;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadMyRelatedClaims(
  items: LostFoundItem[],
  uid: string,
  isAdmin: boolean
): Promise<ItemClaim[]> {
  const itemsWithClaims = items.filter((item) => item.claimCount > 0).slice(0, 20);
  if (itemsWithClaims.length === 0) return [];

  const results = await Promise.all(
    itemsWithClaims.map((item) => loadItemClaims(item, uid, isAdmin))
  );
  const merged = results.flat();
  merged.sort((a, b) => b.createdAtMs - a.createdAtMs);
  return merged;
}

export interface SubmitClaimInput {
  contactInfo: string;
  proofDetails: string;
}

export async function submitClaim(
  user: User,
  item: LostFoundItem,
  input: SubmitClaimInput
): Promise<string> {
  const contactInfo = clampText(input.contactInfo, VALIDATION_LIMITS.CONTACT_MAX);
  const proofDetails = clampText(input.proofDetails, VALIDATION_LIMITS.PROOF_MAX);

  if (contactInfo.length < VALIDATION_LIMITS.CONTACT_MIN) {
    throw new Error('Ingresa un medio de contacto válido (correo institucional o teléfono).');
  }
  if (proofDetails.length < VALIDATION_LIMITS.PROOF_MIN) {
    throw new Error('Describe al menos un rasgo distintivo de verificación (mínimo 8 caracteres).');
  }

  const claimId = makeSafeId('claim');
  const path = `items/${item.id}/claims/${claimId}`;
  const claimType: ClaimType = item.reportType === 'encontrado' ? 'reclamo_propiedad' : 'aviso_hallazgo';
  const claimantName = clampText(
    user.displayName || user.email?.split('@')[0] || 'Usuario Campus',
    VALIDATION_LIMITS.REPORTER_NAME_MAX
  );

  try {
    const batch = writeBatch(db);
    const claimRef = doc(db, 'items', item.id, 'claims', claimId);
    const itemRef = doc(db, 'items', item.id);

    batch.set(claimRef, {
      itemId: item.id,
      itemTitle: clampText(item.title, VALIDATION_LIMITS.TITLE_MAX),
      itemReporterUid: item.reporterUid,
      claimType,
      claimantUid: user.uid,
      claimantName,
      contactInfo,
      proofDetails,
      status: 'pendiente',
      resolutionNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(itemRef, {
      claimCount: increment(1),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return claimId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resolveClaim(
  item: LostFoundItem,
  claim: ItemClaim,
  decision: 'aprobada' | 'rechazada',
  resolutionNote: string
): Promise<void> {
  const path = `items/${item.id}/claims/${claim.id}`;
  const note = clampText(resolutionNote, VALIDATION_LIMITS.RESOLUTION_MAX);

  try {
    const batch = writeBatch(db);
    const claimRef = doc(db, 'items', item.id, 'claims', claim.id);
    batch.update(claimRef, {
      status: decision,
      resolutionNote: note,
      updatedAt: serverTimestamp(),
    });

    if (decision === 'aprobada' && item.status !== 'entregado') {
      const itemRef = doc(db, 'items', item.id);
      batch.update(itemRef, {
        status: 'entregado',
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedCampusExamples(user: User): Promise<void> {
  const path = 'items';
  const reporterName = clampText(
    user.displayName || user.email?.split('@')[0] || 'Coordinación Campus',
    VALIDATION_LIMITS.REPORTER_NAME_MAX
  );

  const today = new Date();
  const fmt = (daysAgo: number) => {
    const d = new Date(today.getTime() - daysAgo * 86400000);
    return d.toISOString().slice(0, 10);
  };

  const samples: Array<{
    folioCode: string;
    reportType: ReportType;
    title: string;
    category: ItemCategory;
    building: string;
    locationDetail: string;
    eventDate: string;
    description: string;
    custodyPoint: string;
    imageKey: ImageKey;
  }> = [
    {
      folioCode: 'OBJ-26-401A',
      reportType: 'encontrado',
      title: 'Mochila de lona gris y termo metálico',
      category: 'mochilas',
      building: 'Biblioteca Central',
      locationDetail: 'Sala de lectura silenciosa, mesa 14 (2do piso)',
      eventDate: fmt(0),
      description: 'Mochila de lona color carbón con compartimento acolchado para portátil y termo plateado de acero inoxidable dejado junto a los enchufes.',
      custodyPoint: 'Módulo de Custodia — Biblioteca Central',
      imageKey: 'laptop',
    },
    {
      folioCode: 'OBJ-26-402B',
      reportType: 'encontrado',
      title: 'Audífonos inalámbricos negros y libreta azul',
      category: 'electronica',
      building: 'Facultad de Ingeniería',
      locationDetail: 'Aula B-204 después del seminario de las 11:00 h',
      eventDate: fmt(1),
      description: 'Audífonos circumaurales color negro mate sin estuche, acompañados de una libreta universitaria azul marino de pasta dura y pluma metálica.',
      custodyPoint: 'Vigilancia Edificio A — Ingeniería',
      imageKey: 'headphones',
    },
    {
      folioCode: 'OBJ-26-403C',
      reportType: 'encontrado',
      title: 'Cordón universitario con llaves y tarjetero',
      category: 'documentos',
      building: 'Rectoría y Servicios Escolares',
      locationDetail: 'Jardineras frente a la explanada principal',
      eventDate: fmt(1),
      description: 'Lanyard azul marino tejido con tres llaves de latón y tarjetero de piel color miel que contiene identificación estudiantil.',
      custodyPoint: 'Oficina de Atención Estudiantil',
      imageKey: 'keys',
    },
    {
      folioCode: 'OBJ-26-404D',
      reportType: 'perdido',
      title: 'Calculadora científica graficadora gris',
      category: 'electronica',
      building: 'Facultad de Ciencias',
      locationDetail: 'Laboratorio de Física 2, bancada central',
      eventDate: fmt(2),
      description: 'Calculadora programable gris oscuro con cubierta deslizable rayada y etiqueta borrada en la parte trasera. Se requiere para examen parcial.',
      custodyPoint: '',
      imageKey: 'none',
    },
    {
      folioCode: 'OBJ-26-405E',
      reportType: 'perdido',
      title: 'Compendio de Derecho Constitucional empastado',
      category: 'libros',
      building: 'Edificio de Humanidades',
      locationDetail: 'Bancas del patio interior, ala poniente',
      eventDate: fmt(3),
      description: 'Libro de texto con separadores de colores en los capítulos 4 y 7, anotaciones a lápiz en los márgenes y firma en la primera hoja.',
      custodyPoint: '',
      imageKey: 'none',
    },
    {
      folioCode: 'OBJ-26-406F',
      reportType: 'encontrado',
      title: 'Chamarra impermeable azul marino talla M',
      category: 'mochilas',
      building: 'Polideportivo Universitario',
      locationDetail: 'Gradas norte de la cancha techada',
      eventDate: fmt(4),
      description: 'Chamarra rompevientos azul marino con cierre frontal termosellado. No contenía objetos en los bolsillos al momento del resguardo.',
      custodyPoint: 'Caseta Polideportivo',
      imageKey: 'none',
    },
  ];

  try {
    const batch = writeBatch(db);
    samples.forEach((sample, idx) => {
      const id = makeSafeId(`sample_${idx}`);
      const ref = doc(db, 'items', id);
      batch.set(ref, {
        ...sample,
        status: 'activo',
        isPublic: true,
        reporterUid: user.uid,
        reporterName,
        claimCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
