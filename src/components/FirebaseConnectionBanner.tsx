import React, { useState, useEffect } from 'react';
import {
  Cloud,
  CheckCircle2,
  LogIn,
  LogOut,
  UploadCloud,
  DownloadCloud,
  RefreshCw,
  Database,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import {
  auth,
  firebaseProjectConfig,
  signInWithGoogle,
  signOutFirebase,
  onAuthStateChanged,
  pushAllToFirestore,
  pullAllFromFirestore,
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
      setErrorMessage(
        err instanceof Error ? err.message : 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้'
      );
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
      const allProjects = StorageService.getProjects();
      const allEquipment = StorageService.getEquipment();
      const allDocuments = StorageService.getProjectDocuments();

      const res = await pushAllToFirestore(allProjects, allEquipment, allDocuments);
      setStatusMessage(
        `ซิงค์ขึ้น Firebase สำเร็จ: ${res.projectsCount} โครงการ, ${res.equipmentCount} อุปกรณ์, ${res.documentsCount} เอกสาร`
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
      const cloudData = await pullAllFromFirestore();
      if (cloudData.projects.length === 0) {
        setStatusMessage(
          'ยังไม่มีข้อมูลโครงการบน Firebase Cloud ของบัญชีนี้ กรุณากดปุ่ม "ซิงค์ขึ้น Firebase" เพื่ออัปโหลดข้อมูลชุดปัจจุบัน'
        );
      } else {
        cloudData.projects.forEach((p) => StorageService.saveProject(p));
        cloudData.equipment.forEach((eq) => StorageService.saveEquipment(eq));
        cloudData.documents.forEach((docItem) => StorageService.saveProjectDocument(docItem));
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
    <div className="bg-slate-900 text-slate-100 rounded-2xl p-3.5 mb-5 border border-slate-800 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Firebase Project Info */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-500/15 text-amber-400 rounded-xl border border-amber-500/30 flex items-center justify-center">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                Firebase Firestore Connected:
                <span className="text-amber-300 font-mono">
                  COMMISSIONING APP ({firebaseProjectConfig.projectId})
                </span>
              </span>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold rounded-full border flex items-center gap-1 ${
                  isConnected
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                {isConnected ? 'Firestore Online' : 'Offline'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              ฐานข้อมูล Cloud Firestore สำหรับจัดเก็บโครงการ, รายการอุปกรณ์ 8 หัวข้อ และคลังเอกสาร (PDF / Word / Excel)
            </p>
          </div>
        </div>

        {/* Right: Auth & Cloud Sync Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {!isAuthReady ? (
            <span className="text-xs text-slate-400 flex items-center gap-1.5 px-3 py-1.5">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              กำลังตรวจสอบสถานะ Firebase Auth...
            </span>
          ) : user ? (
            <>
              <div className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-xl text-[11px] text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span className="truncate max-w-[180px] font-medium">{user.email}</span>
              </div>

              <button
                type="button"
                onClick={handlePushToCloud}
                disabled={isSyncing}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                title="บันทึกข้อมูลโครงการ อุปกรณ์ และคลังเอกสารขึ้น Firebase Firestore"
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
                className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                title="ดึงข้อมูลโครงการ อุปกรณ์ และคลังเอกสารจาก Firebase Firestore"
              >
                {isSyncing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <DownloadCloud className="w-3.5 h-3.5" />
                )}
                <span>ดึงข้อมูลจาก Firebase</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-xl border border-slate-700 transition-all flex items-center gap-1 cursor-pointer"
                title="ออกจากระบบ Firebase"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ออก</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleLogin}
              className="px-3.5 py-1.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 border border-amber-400/30"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>เข้าสู่ระบบ Google เพื่อซิงค์ Firebase Cloud</span>
            </button>
          )}
        </div>
      </div>

      {/* Sync Feedback / Error Strip */}
      {(statusMessage || errorMessage) && (
        <div
          className={`mt-2.5 pt-2 border-t text-xs flex items-center justify-between gap-2 ${
            errorMessage
              ? 'border-rose-900/60 text-rose-300'
              : 'border-slate-800 text-emerald-300'
          }`}
        >
          <div className="flex items-center gap-1.5">
            {errorMessage ? (
              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            ) : (
              <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            )}
            <span className="break-all">{errorMessage || statusMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setStatusMessage('');
              setErrorMessage('');
            }}
            className="text-[11px] text-slate-400 hover:text-white shrink-0 cursor-pointer"
          >
            ปิด
          </button>
        </div>
      )}
    </div>
  );
};
