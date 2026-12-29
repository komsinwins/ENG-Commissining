import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  collection,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  Project,
  Equipment,
  EquipmentCatalogOptions,
  ProjectPersonnelCatalog,
  ProjectDocument,
  SystemType,
  CommissionStatus,
  DocumentFileType,
  DocumentCategory,
} from './types';

// Initialize Firebase SDK from firebase-applet-config.json
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const firebaseProjectConfig = firebaseConfig;

// Blueprint Validation Constants (Synced verbatim with firebase-blueprint.json & firestore.rules)
export const FIREBASE_CONSTRAINTS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  ID_MAX_LEN: 128,
  PROJECT_NAME_MAX_LEN: 200,
  CLIENT_NAME_MAX_LEN: 200,
  SITE_MAX_LEN: 300,
  PROJECT_CODE_MAX_LEN: 100,
  ENGINEER_MAX_LEN: 200,
  DATE_MAX_LEN: 50,
  STATUS_MAX_LEN: 40,
  NOTES_MAX_LEN: 1000,
  DEVICE_TYPE_MAX_LEN: 200,
  BRAND_MAX_LEN: 150,
  MODEL_MAX_LEN: 150,
  DETAILS_MAX_LEN: 1000,
  SERIAL_MAX_LEN: 150,
  ASSET_MAX_LEN: 150,
  INSTALLATION_AREA_MAX_LEN: 200,
  LOCATION_MAX_LEN: 300,
  CATALOG_ITEM_MAX_LEN: 120,
  DOC_CODE_MAX_LEN: 100,
  DOC_TITLE_MAX_LEN: 300,
  DOC_FILE_TYPE_MAX_LEN: 20,
  DOC_CATEGORY_MAX_LEN: 100,
  DOC_FILENAME_MAX_LEN: 255,
  DOC_FILESIZE_MAX_LEN: 50,
  DOC_VERSION_MAX_LEN: 50,
  DOC_UPLOADER_MAX_LEN: 150,
  DOC_SYSTEM_MAX_LEN: 60,
  IMAGE_DATA_URL_MAX_LEN: 400000,
} as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate connection to Firestore on startup
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on /test/connection means Firestore is reachable and rules are active
    return true;
  }
}

testConnection();

// Sanitization helpers adhering to firebase-blueprint.json
function sanitizeId(rawId: string, fallbackPrefix = 'item'): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .slice(0, FIREBASE_CONSTRAINTS.ID_MAX_LEN);
  if (!cleaned || !FIREBASE_CONSTRAINTS.ID_PATTERN.test(cleaned)) {
    return `${fallbackPrefix}-${Date.now()}`;
  }
  return cleaned;
}

function clampString(val: string | undefined | null, maxLen: number, fallback = ''): string {
  const str = String(val ?? fallback).trim();
  return (str || fallback).slice(0, maxLen);
}

// Re-compress oversized base64 images so Firestore equipment documents always remain safely under the 1 MiB limit
async function prepareImageForFirestore(
  dataUrl?: string,
  maxChars = 350000
): Promise<string> {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  const trimmed = dataUrl.trim();
  if (!trimmed) return '';
  if (trimmed.length <= maxChars) return trimmed;

  if (typeof document === 'undefined' || !trimmed.startsWith('data:image/')) {
    return trimmed.length <= FIREBASE_CONSTRAINTS.IMAGE_DATA_URL_MAX_LEN ? trimmed : '';
  }

  const reencode = (maxDim: number, quality: number): Promise<string> =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          let width = img.width;
          let height = img.height;
          if (width > height && width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else if (height >= width && height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve('');
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve('');
        }
      };
      img.onerror = () => resolve('');
      img.src = trimmed;
    });

  const medium = await reencode(800, 0.72);
  if (medium && medium.length <= maxChars) return medium;

  const compact = await reencode(640, 0.58);
  if (compact && compact.length <= maxChars) return compact;

  return compact.length <= FIREBASE_CONSTRAINTS.IMAGE_DATA_URL_MAX_LEN ? compact : '';
}

function isPermissionDeniedError(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code || '';
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    code === 'permission-denied' ||
    code === 'PERMISSION_DENIED' ||
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('PERMISSION_DENIED')
  );
}

function makeUserScopedId(uid: string, rawId: string, fallbackPrefix: string): string {
  const uidTag = sanitizeId(uid, 'u').slice(0, 10);
  const base = sanitizeId(rawId, fallbackPrefix);
  if (base.startsWith(`${uidTag}_`)) return base;
  return `${uidTag}_${base}`.slice(0, FIREBASE_CONSTRAINTS.ID_MAX_LEN);
}

async function resolveProjectDocForUser(
  uid: string,
  rawProjectId: string
): Promise<{ projectId: string; existingSnap: Awaited<ReturnType<typeof getDoc>> | null }> {
  const baseId = sanitizeId(rawProjectId, 'proj');
  try {
    const snap = await getDoc(doc(db, 'projects', baseId));
    return { projectId: baseId, existingSnap: snap };
  } catch (err) {
    if (!isPermissionDeniedError(err)) throw err;
    // Another user already owns this document ID (e.g. default sample proj-001) or the doc does not exist yet
    const scopedId = makeUserScopedId(uid, baseId, 'proj');
    try {
      const snap = await getDoc(doc(db, 'projects', scopedId));
      return { projectId: scopedId, existingSnap: snap };
    } catch (scopedErr) {
      if (!isPermissionDeniedError(scopedErr)) throw scopedErr;
      return { projectId: scopedId, existingSnap: null };
    }
  }
}

async function resolveParentProjectId(uid: string, rawProjectId: string): Promise<string> {
  const baseId = sanitizeId(rawProjectId, 'proj');
  try {
    await getDoc(doc(db, 'projects', baseId));
    return baseId;
  } catch (err) {
    if (!isPermissionDeniedError(err)) throw err;
    return makeUserScopedId(uid, baseId, 'proj');
  }
}

// Google Sign-In / Sign-Out
export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export { onAuthStateChanged };
export type { User };

// Firestore CRUD operations for Projects
export async function syncProjectToFirestore(project: Project): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;

  let path = `projects/${sanitizeId(project.id, 'proj')}`;

  const validStatuses = ['Draft', 'In Progress', 'Commissioned', 'Approved'];
  const safeStatus = validStatuses.includes(project.status) ? project.status : 'Draft';
  const todayStr = new Date().toISOString().split('T')[0];

  const safeSystems = Array.isArray(project.installedSystems)
    ? project.installedSystems
        .filter((s) => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 80))
        .slice(0, 10)
    : [];
  const safeInspector = clampString(
    project.inspectorName || project.engineerName,
    FIREBASE_CONSTRAINTS.ENGINEER_MAX_LEN,
    ''
  );
  const safeProjectManager = clampString(
    project.projectManager,
    FIREBASE_CONSTRAINTS.ENGINEER_MAX_LEN,
    ''
  );

  try {
    const { projectId, existingSnap } = await resolveProjectDocForUser(user.uid, project.id);
    path = `projects/${projectId}`;
    const docRef = doc(db, 'projects', projectId);

    if (existingSnap && existingSnap.exists()) {
      const existingData = existingSnap.data() as { status?: string } | undefined;
      if (existingData?.status === 'Approved') {
        // Respect terminal state lock in firestore.rules
        return projectId;
      }
      await updateDoc(docRef, {
        projectName: clampString(project.projectName, FIREBASE_CONSTRAINTS.PROJECT_NAME_MAX_LEN, 'โครงการคอมมิสชันนิ่ง'),
        installedSystems: safeSystems,
        projectManager: safeProjectManager,
        inspectorName: safeInspector,
        clientName: clampString(project.clientName, FIREBASE_CONSTRAINTS.CLIENT_NAME_MAX_LEN, ''),
        installationSite: clampString(project.installationSite, FIREBASE_CONSTRAINTS.SITE_MAX_LEN, ''),
        projectCode: clampString(project.projectCode, FIREBASE_CONSTRAINTS.PROJECT_CODE_MAX_LEN, projectId),
        engineerName: safeInspector,
        commissioningDate: clampString(project.commissioningDate, FIREBASE_CONSTRAINTS.DATE_MAX_LEN, todayStr),
        status: safeStatus,
        notes: clampString(project.notes, FIREBASE_CONSTRAINTS.NOTES_MAX_LEN, ''),
        updatedDate: clampString(project.updatedDate || todayStr, FIREBASE_CONSTRAINTS.DATE_MAX_LEN, todayStr),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        id: projectId,
        ownerId: user.uid,
        projectName: clampString(project.projectName, FIREBASE_CONSTRAINTS.PROJECT_NAME_MAX_LEN, 'โครงการคอมมิสชันนิ่ง'),
        installedSystems: safeSystems,
        projectManager: safeProjectManager,
        inspectorName: safeInspector,
        clientName: clampString(project.clientName, FIREBASE_CONSTRAINTS.CLIENT_NAME_MAX_LEN, ''),
        installationSite: clampString(project.installationSite, FIREBASE_CONSTRAINTS.SITE_MAX_LEN, ''),
        projectCode: clampString(project.projectCode, FIREBASE_CONSTRAINTS.PROJECT_CODE_MAX_LEN, projectId),
        engineerName: safeInspector,
        commissioningDate: clampString(project.commissioningDate, FIREBASE_CONSTRAINTS.DATE_MAX_LEN, todayStr),
        status: safeStatus,
        notes: clampString(project.notes, FIREBASE_CONSTRAINTS.NOTES_MAX_LEN, ''),
        createdDate: clampString(project.createdDate || todayStr, FIREBASE_CONSTRAINTS.DATE_MAX_LEN, todayStr),
        updatedDate: clampString(project.updatedDate || todayStr, FIREBASE_CONSTRAINTS.DATE_MAX_LEN, todayStr),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return projectId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProjectFromFirestore(rawProjectId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  let path = `projects/${sanitizeId(rawProjectId, 'proj')}`;
  try {
    const { projectId, existingSnap } = await resolveProjectDocForUser(user.uid, rawProjectId);
    path = `projects/${projectId}`;
    if (!existingSnap || !existingSnap.exists()) return;
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Firestore CRUD operations for Equipment
export async function syncEquipmentToFirestore(
  item: Equipment,
  resolvedProjectId?: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;

  const projectId =
    resolvedProjectId || (await resolveParentProjectId(user.uid, item.projectId));
  let equipmentId = sanitizeId(item.id, 'eq');
  let path = `projects/${projectId}/equipment/${equipmentId}`;
  let docRef = doc(db, 'projects', projectId, 'equipment', equipmentId);

  const validSystems: SystemType[] = ['CCTV', 'Access Control', 'Fire Alarm', 'Network', 'Management', 'Other'];
  const safeSystem = validSystems.includes(item.systemType) ? item.systemType : 'Other';
  const validStatuses: CommissionStatus[] = ['Pending', 'In Progress', 'Passed', 'Failed'];
  const safeStatus = validStatuses.includes(item.status) ? item.status : 'Pending';

  const safeBeforeImage = await prepareImageForFirestore(item.beforeImage);
  const safeAfterImage = await prepareImageForFirestore(item.afterImage);

  try {
    let existingSnap: Awaited<ReturnType<typeof getDoc>> | null = null;
    try {
      existingSnap = await getDoc(docRef);
    } catch (readErr) {
      if (!isPermissionDeniedError(readErr)) throw readErr;
      equipmentId = makeUserScopedId(user.uid, item.id, 'eq');
      path = `projects/${projectId}/equipment/${equipmentId}`;
      docRef = doc(db, 'projects', projectId, 'equipment', equipmentId);
      try {
        existingSnap = await getDoc(docRef);
      } catch (scopedErr) {
        if (!isPermissionDeniedError(scopedErr)) throw scopedErr;
        existingSnap = null;
      }
    }
    if (existingSnap && existingSnap.exists()) {
      const existingData = existingSnap.data() as { status?: string } | undefined;
      if (existingData?.status === 'Passed') {
        // Respect terminal state lock in firestore.rules
        return;
      }
      await updateDoc(docRef, {
        systemType: safeSystem,
        deviceType: clampString(item.deviceType, FIREBASE_CONSTRAINTS.DEVICE_TYPE_MAX_LEN, 'Equipment'),
        brand: clampString(item.brand, FIREBASE_CONSTRAINTS.BRAND_MAX_LEN, '-'),
        model: clampString(item.model, FIREBASE_CONSTRAINTS.MODEL_MAX_LEN, '-'),
        details: clampString(item.details, FIREBASE_CONSTRAINTS.DETAILS_MAX_LEN, ''),
        serialNumber: clampString(item.serialNumber, FIREBASE_CONSTRAINTS.SERIAL_MAX_LEN, '-'),
        assetNumber: clampString(item.assetNumber, FIREBASE_CONSTRAINTS.ASSET_MAX_LEN, ''),
        installationArea: clampString(item.installationArea, FIREBASE_CONSTRAINTS.INSTALLATION_AREA_MAX_LEN, ''),
        location: clampString(item.location, FIREBASE_CONSTRAINTS.LOCATION_MAX_LEN, ''),
        status: safeStatus,
        notes: clampString(item.notes, FIREBASE_CONSTRAINTS.NOTES_MAX_LEN, ''),
        beforeImage: safeBeforeImage,
        afterImage: safeAfterImage,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        id: equipmentId,
        projectId,
        ownerId: user.uid,
        systemType: safeSystem,
        deviceType: clampString(item.deviceType, FIREBASE_CONSTRAINTS.DEVICE_TYPE_MAX_LEN, 'Equipment'),
        brand: clampString(item.brand, FIREBASE_CONSTRAINTS.BRAND_MAX_LEN, '-'),
        model: clampString(item.model, FIREBASE_CONSTRAINTS.MODEL_MAX_LEN, '-'),
        details: clampString(item.details, FIREBASE_CONSTRAINTS.DETAILS_MAX_LEN, ''),
        serialNumber: clampString(item.serialNumber, FIREBASE_CONSTRAINTS.SERIAL_MAX_LEN, '-'),
        assetNumber: clampString(item.assetNumber, FIREBASE_CONSTRAINTS.ASSET_MAX_LEN, ''),
        installationArea: clampString(item.installationArea, FIREBASE_CONSTRAINTS.INSTALLATION_AREA_MAX_LEN, ''),
        location: clampString(item.location, FIREBASE_CONSTRAINTS.LOCATION_MAX_LEN, ''),
        status: safeStatus,
        notes: clampString(item.notes, FIREBASE_CONSTRAINTS.NOTES_MAX_LEN, ''),
        beforeImage: safeBeforeImage,
        afterImage: safeAfterImage,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Firestore CRUD for User Equipment Catalog (Editable Device Types & Brands)
export async function syncEquipmentCatalogToFirestore(
  catalog: EquipmentCatalogOptions
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;

  const userId = sanitizeId(user.uid, 'user');
  const path = `equipmentCatalogs/${userId}`;
  const docRef = doc(db, 'equipmentCatalogs', userId);

  const safeDeviceTypes = Array.isArray(catalog.deviceTypes)
    ? catalog.deviceTypes
        .filter((s) => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, FIREBASE_CONSTRAINTS.CATALOG_ITEM_MAX_LEN))
        .slice(0, 100)
    : [];
  const safeBrands = Array.isArray(catalog.brands)
    ? catalog.brands
        .filter((s) => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, FIREBASE_CONSTRAINTS.CATALOG_ITEM_MAX_LEN))
        .slice(0, 100)
    : [];

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        deviceTypes: safeDeviceTypes,
        brands: safeBrands,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        id: userId,
        ownerId: user.uid,
        deviceTypes: safeDeviceTypes,
        brands: safeBrands,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pullEquipmentCatalogFromFirestore(): Promise<EquipmentCatalogOptions | null> {
  const user = auth.currentUser;
  if (!user) return null;

  const userId = sanitizeId(user.uid, 'user');
  const path = `equipmentCatalogs/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'equipmentCatalogs', userId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      deviceTypes: Array.isArray(data.deviceTypes) ? data.deviceTypes : [],
      brands: Array.isArray(data.brands) ? data.brands : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// Firestore CRUD for User Personnel Catalog (Editable Project Managers & Inspectors)
export async function syncPersonnelCatalogToFirestore(
  catalog: ProjectPersonnelCatalog
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;

  const userId = sanitizeId(user.uid, 'user');
  const path = `personnelCatalogs/${userId}`;
  const docRef = doc(db, 'personnelCatalogs', userId);

  const safeProjectManagers = Array.isArray(catalog.projectManagers)
    ? catalog.projectManagers
        .filter((s) => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, FIREBASE_CONSTRAINTS.ENGINEER_MAX_LEN))
        .slice(0, 100)
    : [];
  const safeInspectors = Array.isArray(catalog.inspectors)
    ? catalog.inspectors
        .filter((s) => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, FIREBASE_CONSTRAINTS.ENGINEER_MAX_LEN))
        .slice(0, 100)
    : [];

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        projectManagers: safeProjectManagers,
        inspectors: safeInspectors,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        id: userId,
        ownerId: user.uid,
        projectManagers: safeProjectManagers,
        inspectors: safeInspectors,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pullPersonnelCatalogFromFirestore(): Promise<ProjectPersonnelCatalog | null> {
  const user = auth.currentUser;
  if (!user) return null;

  const userId = sanitizeId(user.uid, 'user');
  const path = `personnelCatalogs/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'personnelCatalogs', userId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      projectManagers: Array.isArray(data.projectManagers) ? data.projectManagers : [],
      inspectors: Array.isArray(data.inspectors) ? data.inspectors : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteEquipmentFromFirestore(rawProjectId: string, rawEquipmentId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const projectId = await resolveParentProjectId(user.uid, rawProjectId);
  let equipmentId = sanitizeId(rawEquipmentId, 'eq');
  let path = `projects/${projectId}/equipment/${equipmentId}`;
  try {
    try {
      await getDoc(doc(db, 'projects', projectId, 'equipment', equipmentId));
    } catch (readErr) {
      if (!isPermissionDeniedError(readErr)) throw readErr;
      equipmentId = makeUserScopedId(user.uid, rawEquipmentId, 'eq');
      path = `projects/${projectId}/equipment/${equipmentId}`;
    }
    await deleteDoc(doc(db, 'projects', projectId, 'equipment', equipmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Firestore CRUD operations for Project Documents (PDF, Word, Excel)
export async function syncDocumentToFirestore(
  item: ProjectDocument,
  resolvedProjectId?: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;

  const projectId =
    resolvedProjectId || (await resolveParentProjectId(user.uid, item.projectId));
  let documentId = sanitizeId(item.id, 'doc');
  let path = `projects/${projectId}/documents/${documentId}`;
  let docRef = doc(db, 'projects', projectId, 'documents', documentId);

  const validTypes: DocumentFileType[] = ['PDF', 'Word', 'Excel'];
  const safeFileType = validTypes.includes(item.fileType) ? item.fileType : 'PDF';
  const todayStr = new Date().toISOString().split('T')[0];

  try {
    let existingSnap: Awaited<ReturnType<typeof getDoc>> | null = null;
    try {
      existingSnap = await getDoc(docRef);
    } catch (readErr) {
      if (!isPermissionDeniedError(readErr)) throw readErr;
      documentId = makeUserScopedId(user.uid, item.id, 'doc');
      path = `projects/${projectId}/documents/${documentId}`;
      docRef = doc(db, 'projects', projectId, 'documents', documentId);
      try {
        existingSnap = await getDoc(docRef);
      } catch (scopedErr) {
        if (!isPermissionDeniedError(scopedErr)) throw scopedErr;
        existingSnap = null;
      }
    }
    if (existingSnap && existingSnap.exists()) {
      await updateDoc(docRef, {
        documentCode: clampString(item.documentCode, FIREBASE_CONSTRAINTS.DOC_CODE_MAX_LEN, documentId),
        title: clampString(item.title, FIREBASE_CONSTRAINTS.DOC_TITLE_MAX_LEN, 'เอกสารโครงการ'),
        fileType: safeFileType,
        category: clampString(item.category, FIREBASE_CONSTRAINTS.DOC_CATEGORY_MAX_LEN, 'Other'),
        fileName: clampString(item.fileName, FIREBASE_CONSTRAINTS.DOC_FILENAME_MAX_LEN, 'document.pdf'),
        fileSize: clampString(item.fileSize, FIREBASE_CONSTRAINTS.DOC_FILESIZE_MAX_LEN, '100 KB'),
        version: clampString(item.version, FIREBASE_CONSTRAINTS.DOC_VERSION_MAX_LEN, 'Rev.01'),
        uploadedBy: clampString(item.uploadedBy, FIREBASE_CONSTRAINTS.DOC_UPLOADER_MAX_LEN, 'วิศวกรโครงการ'),
        uploadedDate: clampString(item.uploadedDate, FIREBASE_CONSTRAINTS.DATE_MAX_LEN, todayStr),
        systemType: clampString(item.systemType || 'All Systems', FIREBASE_CONSTRAINTS.DOC_SYSTEM_MAX_LEN, 'All Systems'),
        notes: clampString(item.notes, FIREBASE_CONSTRAINTS.NOTES_MAX_LEN, ''),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        id: documentId,
        projectId,
        ownerId: user.uid,
        documentCode: clampString(item.documentCode, FIREBASE_CONSTRAINTS.DOC_CODE_MAX_LEN, documentId),
        title: clampString(item.title, FIREBASE_CONSTRAINTS.DOC_TITLE_MAX_LEN, 'เอกสารโครงการ'),
        fileType: safeFileType,
        category: clampString(item.category, FIREBASE_CONSTRAINTS.DOC_CATEGORY_MAX_LEN, 'Other'),
        fileName: clampString(item.fileName, FIREBASE_CONSTRAINTS.DOC_FILENAME_MAX_LEN, 'document.pdf'),
        fileSize: clampString(item.fileSize, FIREBASE_CONSTRAINTS.DOC_FILESIZE_MAX_LEN, '100 KB'),
        version: clampString(item.version, FIREBASE_CONSTRAINTS.DOC_VERSION_MAX_LEN, 'Rev.01'),
        uploadedBy: clampString(item.uploadedBy, FIREBASE_CONSTRAINTS.DOC_UPLOADER_MAX_LEN, 'วิศวกรโครงการ'),
        uploadedDate: clampString(item.uploadedDate, FIREBASE_CONSTRAINTS.DATE_MAX_LEN, todayStr),
        systemType: clampString(item.systemType || 'All Systems', FIREBASE_CONSTRAINTS.DOC_SYSTEM_MAX_LEN, 'All Systems'),
        notes: clampString(item.notes, FIREBASE_CONSTRAINTS.NOTES_MAX_LEN, ''),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDocumentFromFirestore(rawProjectId: string, rawDocumentId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const projectId = await resolveParentProjectId(user.uid, rawProjectId);
  let documentId = sanitizeId(rawDocumentId, 'doc');
  let path = `projects/${projectId}/documents/${documentId}`;
  try {
    try {
      await getDoc(doc(db, 'projects', projectId, 'documents', documentId));
    } catch (readErr) {
      if (!isPermissionDeniedError(readErr)) throw readErr;
      documentId = makeUserScopedId(user.uid, rawDocumentId, 'doc');
      path = `projects/${projectId}/documents/${documentId}`;
    }
    await deleteDoc(doc(db, 'projects', projectId, 'documents', documentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Push all local commissioning records to Firestore
export async function pushAllToFirestore(
  projects: Project[],
  equipmentList: Equipment[],
  documentList: ProjectDocument[]
): Promise<{ projectsCount: number; equipmentCount: number; documentsCount: number }> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('กรุณาเข้าสู่ระบบด้วย Google ก่อนซิงค์ข้อมูลขึ้น Firebase Firestore');
  }

  let projectsCount = 0;
  let equipmentCount = 0;
  let documentsCount = 0;

  const projectIdMap = new Map<string, string>();
  for (const proj of projects) {
    const resolvedId = await syncProjectToFirestore(proj);
    if (resolvedId) {
      projectIdMap.set(sanitizeId(proj.id, 'proj'), resolvedId);
    }
    projectsCount++;
  }

  for (const eq of equipmentList) {
    const resolvedParentId = projectIdMap.get(sanitizeId(eq.projectId, 'proj'));
    if (resolvedParentId) {
      await syncEquipmentToFirestore(eq, resolvedParentId);
      equipmentCount++;
    }
  }

  for (const docItem of documentList) {
    const resolvedParentId = projectIdMap.get(sanitizeId(docItem.projectId, 'proj'));
    if (resolvedParentId) {
      await syncDocumentToFirestore(docItem, resolvedParentId);
      documentsCount++;
    }
  }

  return { projectsCount, equipmentCount, documentsCount };
}

// Pull all commissioning records owned by current user from Firestore
export async function pullAllFromFirestore(): Promise<{
  projects: Project[];
  equipment: Equipment[];
  documents: ProjectDocument[];
}> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('กรุณาเข้าสู่ระบบด้วย Google ก่อนดึงข้อมูลจาก Firebase Firestore');
  }

  const projects: Project[] = [];
  const equipment: Equipment[] = [];
  const documents: ProjectDocument[] = [];

  const projectsPath = 'projects';
  try {
    const qProjects = query(collection(db, 'projects'), where('ownerId', '==', user.uid));
    const projSnap = await getDocs(qProjects);

    for (const projDoc of projSnap.docs) {
      const pData = projDoc.data();
      const projId = pData.id || projDoc.id;

      projects.push({
        id: projId,
        projectName: pData.projectName || '',
        installedSystems: Array.isArray(pData.installedSystems) ? pData.installedSystems : [],
        projectManager: pData.projectManager || '',
        inspectorName: pData.inspectorName || pData.engineerName || '',
        clientName: pData.clientName || '',
        installationSite: pData.installationSite || '',
        projectCode: pData.projectCode || projId,
        engineerName: pData.inspectorName || pData.engineerName || '',
        commissioningDate: pData.commissioningDate || '',
        status: pData.status || 'Draft',
        notes: pData.notes || '',
        createdDate: pData.createdDate || new Date().toISOString().split('T')[0],
        updatedDate: pData.updatedDate || new Date().toISOString().split('T')[0],
      });

      // Fetch Equipment subcollection
      const eqPath = `projects/${projId}/equipment`;
      try {
        const qEq = query(
          collection(db, 'projects', projId, 'equipment'),
          where('ownerId', '==', user.uid),
          where('projectId', '==', projId)
        );
        const eqSnap = await getDocs(qEq);
        eqSnap.docs.forEach((eDoc) => {
          const eData = eDoc.data();
          equipment.push({
            id: eData.id || eDoc.id,
            projectId: eData.projectId || projId,
            systemType: (eData.systemType as SystemType) || 'Other',
            deviceType: eData.deviceType || '',
            brand: eData.brand || '',
            model: eData.model || '',
            details: eData.details || '',
            serialNumber: eData.serialNumber || '',
            assetNumber: eData.assetNumber || '',
            installationArea: eData.installationArea || '',
            location: eData.location || '',
            status: (eData.status as CommissionStatus) || 'Pending',
            notes: eData.notes || '',
            beforeImage: typeof eData.beforeImage === 'string' ? eData.beforeImage : '',
            afterImage: typeof eData.afterImage === 'string' ? eData.afterImage : '',
          });
        });
      } catch (eqErr) {
        handleFirestoreError(eqErr, OperationType.LIST, eqPath);
      }

      // Fetch Documents subcollection
      const docPath = `projects/${projId}/documents`;
      try {
        const qDocs = query(
          collection(db, 'projects', projId, 'documents'),
          where('ownerId', '==', user.uid),
          where('projectId', '==', projId)
        );
        const docSnap = await getDocs(qDocs);
        docSnap.docs.forEach((dDoc) => {
          const dData = dDoc.data();
          documents.push({
            id: dData.id || dDoc.id,
            projectId: dData.projectId || projId,
            documentCode: dData.documentCode || '',
            title: dData.title || '',
            fileType: (dData.fileType as DocumentFileType) || 'PDF',
            category: (dData.category as DocumentCategory) || 'Other',
            fileName: dData.fileName || '',
            fileSize: dData.fileSize || '',
            version: dData.version || 'Rev.01',
            uploadedBy: dData.uploadedBy || '',
            uploadedDate: dData.uploadedDate || '',
            systemType: (dData.systemType as SystemType | 'All Systems') || 'All Systems',
            notes: dData.notes || '',
          });
        });
      } catch (docErr) {
        handleFirestoreError(docErr, OperationType.LIST, docPath);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, projectsPath);
  }

  return { projects, equipment, documents };
}
