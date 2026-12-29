import React, { useState, useEffect } from 'react';
import {
  LogIn,
  LogOut,
  UploadCloud,
  DownloadCloud,
  RefreshCw,
  AlertCircle,
  Cloud,
} from 'lucide-react';
import {
  auth,
  firebaseProjectConfig,
  signInWithGoogle,
  signOutFirebase,
  onAuthStateChanged,
  pushAllToFirestore,
  pullAllFromFirestore,
  syncEquipmentCatalogToFirestore,
  pullEquipmentCatalogFromFirestore,
  testConnection,
  User,
} from '../firebase';
import { StorageService } from '../services/storageService';

interface FirebaseConnectionBannerProps {
  onDataSynced: () => void;
}

export const FirebaseConnectionBanner: React.FC<FirebaseConnectionBannerProps> = ({
  onDataSynced,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    testConnection().then((ok) => setIsConnected(ok));
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setErrorMessage('');
    try {
      const loggedInUser = await signInWithGoogle();
      setStatusMessage(`เข้าสู่ระบบสำเร็จ: ${loggedInUser.email}`);
    } catch (err) {
      const code = (err as { code?: string } | null)?.code || '';
      const raw = err instanceof Error ? err.message : String(err || '');
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMessage('ยกเลิกการเข้าสู่ระบบด้วย Google');
      } else if (code === 'auth/popup-blocked') {
        setErrorMessage('เบราว์เซอร์บล็อกหน้าต่างเข้าสู่ระบบ กรุณาอนุญาต Popup แล้วลองใหม่อีกครั้ง');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMessage(
          `โดเมน ${window.location.hostname} ยังไม่ได้รับอนุญาตใน Firebase Authentication (กรุณาเพิ่มโดเมนนี้ใน Firebase Console → Authentication → Settings → Authorized domains)`
        );
      } else if (
        raw.includes('access_denied') ||
        raw.includes('admin_policy_enforced') ||
        code === 'auth/internal-error'
      ) {
        setErrorMessage(
          'บัญชีนี้ยังไม่สามารถเข้าสู่ระบบ Google ได้ หากหน้าจอ OAuth Consent Screen อยู่ในโหมด Testing กรุณาเพิ่มอีเมลใน Test users หรือเปลี่ยนเป็นโหมด Published ใน Google Cloud Console'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setErrorMessage('ยังไม่ได้เปิดใช้งาน Google Sign-In ใน Firebase Console → Authentication → Sign-in method');
      } else {
        setErrorMessage(raw || 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้');
      }
    }
  };

  const handleLogout = async () => {
    setErrorMessage('');
    await signOutFirebase();
    setStatusMessage('ออกจากระบบ Firebase เรียบร้อยแล้ว');
  };

  const handlePushToCloud = async () => {
    if (!user) return;
    setIsSyncing(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await StorageService.flushAllToDurableStorage();
      const allProjects = StorageService.getProjects();
      const allEquipment = StorageService.getEquipment();
      const allDocuments = StorageService.getProjectDocuments();
      const catalog = StorageService.getEquipmentCatalog();

      const res = await pushAllToFirestore(allProjects, allEquipment, allDocuments);
      await syncEquipmentCatalogToFirestore(catalog);
      setStatusMessage(
        `ซิงค์ขึ้น Firebase สำเร็จ: ${res.projectsCount} โครงการ, ${res.equipmentCount} อุปกรณ์ (รวมรูปภาพ), ${res.documentsCount} เอกสาร`
      );
      onDataSynced();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการซิงค์ข้อมูลขึ้น Firebase'
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePullFromCloud = async () => {
    if (!user) return;
    setIsSyncing(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const [cloudData, cloudCatalog] = await Promise.all([
        pullAllFromFirestore(),
        pullEquipmentCatalogFromFirestore().catch(() => null),
      ]);
      if (cloudCatalog && (cloudCatalog.deviceTypes.length > 0 || cloudCatalog.brands.length > 0)) {
        StorageService.saveEquipmentCatalog(cloudCatalog);
      }
      if (cloudData.projects.length === 0) {
        setStatusMessage(
          'ยังไม่มีข้อมูลโครงการบน Firebase Cloud ของบัญชีนี้ กรุณากดปุ่ม "ซิงค์ขึ้น Firebase"'
        );
      } else {
        cloudData.projects.forEach((p) => StorageService.saveProject(p));
        // Merge equipment safely so local photos are never overwritten by empty cloud fields
        cloudData.equipment.forEach((eq) => StorageService.mergeEquipmentFromCloud(eq));
        cloudData.documents.forEach((docItem) => StorageService.saveProjectDocument(docItem));
        await StorageService.flushAllToDurableStorage();
        setStatusMessage(
          `ดึงข้อมูลจาก Firebase สำเร็จ: ${cloudData.projects.length} โครงการ, ${cloudData.equipment.length} อุปกรณ์, ${cloudData.documents.length} เอกสาร`
        );
        onDataSynced();
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการดึงข้อมูลจาก Firebase'
      );
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Quiet Firebase Metadata */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">ฐานข้อมูล Firebase Cloud</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-slate-500">{firebaseProjectConfig.projectId}</span>
          <span aria-hidden="true">·</span>
          <span className={isConnected ? 'text-emerald-700 font-medium' : 'text-rose-600 font-medium'}>
            {isConnected ? 'พร้อมเชื่อมต่อ' : 'ออฟไลน์'}
          </span>
        </div>

        {/* Right: Auth & Cloud Sync Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {!isAuthReady ? (
            <span className="text-xs text-slate-400 inline-flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              กำลังตรวจสอบสิทธิ์...
            </span>
          ) : user ? (
            <>
              <span className="text-xs text-slate-600 font-medium mr-1 truncate max-w-[180px]">
                {user.email}
              </span>
              <button
                type="button"
                onClick={handlePushToCloud}
                disabled={isSyncing}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isSyncing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UploadCloud className="w-3.5 h-3.5" />
                )}
                <span>ซิงค์ขึ้น Firebase</span>
              </button>
              <button
                type="button"
                onClick={handlePullFromCloud}
                disabled={isSyncing}
                className="px-3 py-1.5 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 border border-slate-200 text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isSyncing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <DownloadCloud className="w-3.5 h-3.5" />
                )}
                <span>ดึงจาก Firebase</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="px-2.5 py-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                title="ออกจากระบบ"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>ออก</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleLogin}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>เข้าสู่ระบบ Google เพื่อซิงค์ข้อมูล</span>
            </button>
          )}
        </div>
      </div>

      {(statusMessage || errorMessage) && (
        <div
          className={`mt-2.5 pt-2 border-t text-xs flex items-center justify-between gap-2 ${
            errorMessage
              ? 'border-rose-100 text-rose-700'
              : 'border-slate-100 text-emerald-700'
          }`}
        >
          <div className="flex items-center gap-1.5">
            {errorMessage ? (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Cloud className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="break-all">{errorMessage || statusMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setStatusMessage('');
              setErrorMessage('');
            }}
            className="text-slate-400 hover:text-slate-700 shrink-0 cursor-pointer"
          >
            ปิด
          </button>
        </div>
      )}
    </div>
  );
};
