import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import {
  db,
  User,
  OperationType,
  handleFirestoreError,
} from '../firebase';
import {
  EfetivoItem,
  FotoItem,
  RDOData,
  RDODefaultProfile,
  RecurringActivityItem,
  getTodayDateString,
} from '../types';
import {
  getDefaultEfetivo,
  getDefaultProfile,
  getRecurringActivities,
  getRecurringSectors,
} from './defaults';
import { ensureFirestoreSafeImageDataUrl } from './imageUtils';

export interface CloudPreferencesData {
  profile: RDODefaultProfile;
  efetivoPadrao: EfetivoItem[];
  recurringActivities: RecurringActivityItem[];
  recurringSectors: string[];
}

function sanitizeId(raw: string | undefined, prefix: string): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  if (cleaned.length >= 1) return cleaned;
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

function sanitizeDateString(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  return getTodayDateString();
}

function sanitizeEfetivoList(list: EfetivoItem[]): EfetivoItem[] {
  return (Array.isArray(list) ? list : []).slice(0, 50).map((item, idx) => ({
    id: sanitizeId(item?.id, `ef_${idx + 1}`).slice(0, 64),
    funcao: String(item?.funcao || '').trim().slice(0, 100),
    qtd: Math.min(9999, Math.max(0, Math.round(Number(item?.qtd) || 0))),
  }));
}

function sanitizeRecurringActivitiesList(
  items: RecurringActivityItem[]
): RecurringActivityItem[] {
  return (Array.isArray(items) ? items : [])
    .filter((item) => typeof item?.text === 'string' && item.text.trim().length > 0)
    .slice(0, 100)
    .map((item, idx) => {
      const clean: RecurringActivityItem = {
        id: sanitizeId(item.id, `rec_${idx + 1}`).slice(0, 64),
        text: item.text.trim().slice(0, 300),
      };
      const setorTrimmed = typeof item.setor === 'string' ? item.setor.trim().slice(0, 80) : '';
      if (setorTrimmed) {
        clean.setor = setorTrimmed;
      }
      return clean;
    });
}

function sanitizeRecurringSectorsList(sectors: string[]): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const s of Array.isArray(sectors) ? sectors : []) {
    const trimmed = String(s || '').trim().slice(0, 80);
    if (trimmed && !seen.has(trimmed.toLowerCase())) {
      seen.add(trimmed.toLowerCase());
      unique.push(trimmed);
      if (unique.length >= 50) break;
    }
  }
  return unique;
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val) {
    return val;
  }
  return new Date().toISOString();
}

export async function ensureUserProfileDoc(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const displayName = (user.displayName || 'Engenheiro').trim().slice(0, 120);
  const photoURL = (user.photoURL || '').trim().slice(0, 500);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      if (data.displayName !== displayName || data.photoURL !== photoURL) {
        await updateDoc(userRef, {
          displayName,
          photoURL,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCloudPreferences(
  uid: string
): Promise<CloudPreferencesData | null> {
  const path = `users/${uid}/preferences/defaults`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'preferences', 'defaults'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      profile: {
        obra: typeof d.obra === 'string' ? d.obra : '',
        engenheiro: typeof d.engenheiro === 'string' ? d.engenheiro : '',
        crea: typeof d.crea === 'string' ? d.crea : '',
      },
      efetivoPadrao: Array.isArray(d.efetivoPadrao)
        ? sanitizeEfetivoList(d.efetivoPadrao)
        : getDefaultEfetivo(),
      recurringActivities: Array.isArray(d.recurringActivities)
        ? sanitizeRecurringActivitiesList(d.recurringActivities)
        : getRecurringActivities(),
      recurringSectors: Array.isArray(d.recurringSectors)
        ? sanitizeRecurringSectorsList(d.recurringSectors)
        : getRecurringSectors(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudPreferences(
  user: User,
  partial: Partial<{
    profile: RDODefaultProfile;
    efetivoPadrao: EfetivoItem[];
    recurringActivities: RecurringActivityItem[];
    recurringSectors: string[];
  }>
): Promise<void> {
  await ensureUserProfileDoc(user);
  const path = `users/${user.uid}/preferences/defaults`;
  const prefRef = doc(db, 'users', user.uid, 'preferences', 'defaults');

  try {
    const snap = await getDoc(prefRef);
    const localProfile = getDefaultProfile();
    const profileToUse = partial.profile ?? localProfile;

    if (!snap.exists()) {
      await setDoc(prefRef, {
        ownerId: user.uid,
        obra: (profileToUse.obra || '').trim().slice(0, 200),
        engenheiro: (profileToUse.engenheiro || '').trim().slice(0, 150),
        crea: (profileToUse.crea || '').trim().slice(0, 100),
        efetivoPadrao: sanitizeEfetivoList(
          partial.efetivoPadrao ?? getDefaultEfetivo()
        ),
        recurringActivities: sanitizeRecurringActivitiesList(
          partial.recurringActivities ?? getRecurringActivities()
        ),
        recurringSectors: sanitizeRecurringSectorsList(
          partial.recurringSectors ?? getRecurringSectors()
        ),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const updatePayload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (partial.profile) {
        updatePayload.obra = (partial.profile.obra || '').trim().slice(0, 200);
        updatePayload.engenheiro = (partial.profile.engenheiro || '').trim().slice(0, 150);
        updatePayload.crea = (partial.profile.crea || '').trim().slice(0, 100);
      }
      if (partial.efetivoPadrao !== undefined) {
        updatePayload.efetivoPadrao = sanitizeEfetivoList(partial.efetivoPadrao);
      }
      if (partial.recurringActivities !== undefined) {
        updatePayload.recurringActivities = sanitizeRecurringActivitiesList(
          partial.recurringActivities
        );
      }
      if (partial.recurringSectors !== undefined) {
        updatePayload.recurringSectors = sanitizeRecurringSectorsList(
          partial.recurringSectors
        );
      }
      await updateDoc(prefRef, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeCloudRDOs(
  uid: string,
  onData: (rdos: RDOData[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/rdos`;
  const q = query(
    collection(db, 'users', uid, 'rdos'),
    where('ownerId', '==', uid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: RDOData[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
          obra: String(d.obra || ''),
          data: String(d.data || ''),
          engenheiro: String(d.engenheiro || ''),
          crea: String(d.crea || ''),
          climaManha: String(d.climaManha || ''),
          climaTarde: String(d.climaTarde || ''),
          praticabilidade: String(d.praticabilidade || ''),
          efetivo: Array.isArray(d.efetivo) ? d.efetivo : [],
          atividades: String(d.atividades || ''),
          ocorrencias: String(d.ocorrencias || ''),
          fotos: [],
          fotoCount: typeof d.fotoCount === 'number' ? d.fotoCount : 0,
        };
      });

      list.sort((a, b) => {
        const dateDiff = (b.data || '').localeCompare(a.data || '');
        if (dateDiff !== 0) return dateDiff;
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      });

      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function loadCloudRDOPhotos(
  uid: string,
  rdoId: string
): Promise<FotoItem[]> {
  const safeRdoId = sanitizeId(rdoId, 'rdo');
  const path = `users/${uid}/rdos/${safeRdoId}/fotos`;
  try {
    const q = query(
      collection(db, 'users', uid, 'rdos', safeRdoId, 'fotos'),
      where('ownerId', '==', uid),
      where('rdoId', '==', safeRdoId),
      limit(30)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: String(d.id || docSnap.id),
        src: String(d.src || ''),
        descricao: String(d.descricao || ''),
        ordem: Number(d.ordem ?? 0),
      };
    });
    list.sort((a, b) => a.ordem - b.ordem);
    return list.map(({ id, src, descricao }) => ({ id, src, descricao }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudRDO(user: User, rdo: RDOData): Promise<RDOData> {
  await ensureUserProfileDoc(user);

  const safeRdoId = sanitizeId(rdo.id, 'rdo');
  const rdoPath = `users/${user.uid}/rdos/${safeRdoId}`;
  const rdoRef = doc(db, 'users', user.uid, 'rdos', safeRdoId);

  const rawFotos = (Array.isArray(rdo.fotos) ? rdo.fotos : []).slice(0, 30);
  const safeFotos: FotoItem[] = [];
  for (let i = 0; i < rawFotos.length; i++) {
    const f = rawFotos[i];
    if (!f?.src) continue;
    const safeSrc = await ensureFirestoreSafeImageDataUrl(f.src, 750000);
    safeFotos.push({
      id: sanitizeId(f.id, `foto_${i + 1}`),
      src: safeSrc.slice(0, 900000),
      descricao: String(f.descricao || '').trim().slice(0, 300),
    });
  }

  const sanitizedFields = {
    obra: (rdo.obra || '').trim().slice(0, 200),
    data: sanitizeDateString(rdo.data),
    engenheiro: (rdo.engenheiro || '').trim().slice(0, 150),
    crea: (rdo.crea || '').trim().slice(0, 100),
    climaManha: (rdo.climaManha || '').trim().slice(0, 60),
    climaTarde: (rdo.climaTarde || '').trim().slice(0, 60),
    praticabilidade: (rdo.praticabilidade || '').trim().slice(0, 80),
    efetivo: sanitizeEfetivoList(rdo.efetivo),
    atividades: String(rdo.atividades || '').slice(0, 15000),
    ocorrencias: String(rdo.ocorrencias || '').slice(0, 10000),
    fotoCount: safeFotos.length,
  };

  try {
    const existingSnap = await getDoc(rdoRef);
    const existingFotosSnap = existingSnap.exists()
      ? await getDocs(
          query(
            collection(db, 'users', user.uid, 'rdos', safeRdoId, 'fotos'),
            where('ownerId', '==', user.uid),
            where('rdoId', '==', safeRdoId),
            limit(30)
          )
        )
      : null;

    const existingFotosMap = new Map<
      string,
      { src: string; descricao: string; ordem: number }
    >();
    if (existingFotosSnap) {
      existingFotosSnap.forEach((docSnap) => {
        const d = docSnap.data();
        existingFotosMap.set(docSnap.id, {
          src: String(d.src || ''),
          descricao: String(d.descricao || ''),
          ordem: Number(d.ordem || 0),
        });
      });
    }

    const batch = writeBatch(db);

    if (!existingSnap.exists()) {
      batch.set(rdoRef, {
        id: safeRdoId,
        ownerId: user.uid,
        ...sanitizedFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(rdoRef, {
        ...sanitizedFields,
        updatedAt: serverTimestamp(),
      });
    }

    const keptPhotoIds = new Set<string>();
    safeFotos.forEach((foto, index) => {
      keptPhotoIds.add(foto.id);
      const fotoRef = doc(db, 'users', user.uid, 'rdos', safeRdoId, 'fotos', foto.id);
      const prev = existingFotosMap.get(foto.id);
      if (!prev) {
        batch.set(fotoRef, {
          id: foto.id,
          rdoId: safeRdoId,
          ownerId: user.uid,
          src: foto.src,
          descricao: foto.descricao,
          ordem: index,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (
        prev.descricao !== foto.descricao ||
        prev.ordem !== index ||
        prev.src !== foto.src
      ) {
        batch.update(fotoRef, {
          src: foto.src,
          descricao: foto.descricao,
          ordem: index,
          updatedAt: serverTimestamp(),
        });
      }
    });

    for (const oldId of existingFotosMap.keys()) {
      if (!keptPhotoIds.has(oldId)) {
        const oldRef = doc(db, 'users', user.uid, 'rdos', safeRdoId, 'fotos', oldId);
        batch.delete(oldRef);
      }
    }

    await batch.commit();

    return {
      ...rdo,
      id: safeRdoId,
      fotos: safeFotos,
      fotoCount: safeFotos.length,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, rdoPath);
  }
}

export async function deleteCloudRDO(uid: string, rdoId: string): Promise<void> {
  const safeRdoId = sanitizeId(rdoId, 'rdo');
  const rdoPath = `users/${uid}/rdos/${safeRdoId}`;
  try {
    const fotosSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'rdos', safeRdoId, 'fotos'),
        where('ownerId', '==', uid),
        where('rdoId', '==', safeRdoId),
        limit(30)
      )
    );
    const batch = writeBatch(db);
    fotosSnap.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });
    batch.delete(doc(db, 'users', uid, 'rdos', safeRdoId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, rdoPath);
  }
}

export async function syncLocalRDOsToCloud(
  user: User,
  localRdos: RDOData[],
  existingCloudIds: Set<string>
): Promise<number> {
  let uploaded = 0;
  for (const rdo of localRdos) {
    const safeId = sanitizeId(rdo.id, 'rdo');
    if (!existingCloudIds.has(safeId)) {
      await saveCloudRDO(user, { ...rdo, id: safeId });
      uploaded++;
    }
  }
  return uploaded;
}
