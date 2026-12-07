import React, { useRef, useState, useEffect } from 'react';
import {
  BarChart3,
  Cpu,
  Network,
  Globe,
  Camera,
  ShieldCheck,
  Server,
  KeyRound,
  Flame,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Layers,
  ArrowRight,
  SlidersHorizontal,
  FolderOpen,
} from 'lucide-react';
import { TabType } from '../types';

interface NavigationTabsProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  counts: {
    equipment: number;
    vlan: number;
    ip: number;
    cctv: number;
    cctvHandover: number;
    recorder: number;
    accessControl: number;
    accessControlHandover: number;
    fireAlarm: number;
    networkSwitch: number;
    documents?: number;
  };
}

export type CategoryKey = 'all' | 'overview' | 'network' | 'cctv' | 'security';

interface TabItem {
  id: TabType;
  label: string;
  shortLabel: string;
  stepNumber: string;
  count?: number;
  icon: React.ElementType;
  accentColor: string;
  activeBg: string;
  category: CategoryKey;
  categoryLabel: string;
}

export const NavigationTabs: React.FC<NavigationTabsProps> = ({
  activeTab,
  setActiveTab,
  counts,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('all');

  const tabs: TabItem[] = [
    // 1. Overview
    {
      id: 'dashboard',
      label: 'แดชบอร์ดสรุปภาพรวม',
      shortLabel: 'Dashboard',
      stepNumber: '0',
      icon: BarChart3,
      accentColor: 'text-blue-500',
      activeBg: 'from-blue-600 to-indigo-600 shadow-blue-500/25',
      category: 'overview',
      categoryLabel: 'ภาพรวม',
    },
    {
      id: 'equipment',
      label: 'ทะเบียนอุปกรณ์รวม',
      shortLabel: '1. อุปกรณ์',
      stepNumber: '1',
      count: counts.equipment,
      icon: Cpu,
      accentColor: 'text-indigo-400',
      activeBg: 'from-indigo-600 to-blue-600 shadow-indigo-500/25',
      category: 'overview',
      categoryLabel: 'ภาพรวม',
    },
    {
      id: 'documents',
      label: 'คลังเอกสารโครงการ (PDF/Word/Excel)',
      shortLabel: '9. คลังเอกสาร',
      stepNumber: '9',
      count: counts.documents,
      icon: FolderOpen,
      accentColor: 'text-teal-400',
      activeBg: 'from-teal-600 to-blue-600 shadow-teal-500/25',
      category: 'overview',
      categoryLabel: 'คลังเอกสาร PDF/Word/Excel',
    },

    // 2. Network & IP
    {
      id: 'vlan',
      label: 'ช่วง IP & VLAN Subnet',
      shortLabel: '2. VLAN & IP',
      stepNumber: '2',
      count: counts.vlan,
      icon: Network,
      accentColor: 'text-cyan-400',
      activeBg: 'from-cyan-600 to-blue-600 shadow-cyan-500/25',
      category: 'network',
      categoryLabel: 'ระบบเครือข่าย',
    },
    {
      id: 'ip',
      label: 'ตั้งค่า IP Address',
      shortLabel: '3. IP Address',
      stepNumber: '3',
      count: counts.ip,
      icon: Globe,
      accentColor: 'text-teal-400',
      activeBg: 'from-teal-600 to-emerald-600 shadow-teal-500/25',
      category: 'network',
      categoryLabel: 'ระบบเครือข่าย',
    },
    {
      id: 'network_switch',
      label: 'สวิตช์เครือข่าย Switch',
      shortLabel: '8. Switch',
      stepNumber: '8',
      count: counts.networkSwitch,
      icon: Network,
      accentColor: 'text-sky-400',
      activeBg: 'from-sky-600 to-indigo-600 shadow-sky-500/25',
      category: 'network',
      categoryLabel: 'ระบบเครือข่าย',
    },

    // 3. CCTV System
    {
      id: 'cctv',
      label: 'กล้อง CCTV ติดตั้ง',
      shortLabel: '4. CCTV',
      stepNumber: '4',
      count: counts.cctv,
      icon: Camera,
      accentColor: 'text-indigo-400',
      activeBg: 'from-indigo-600 to-violet-600 shadow-indigo-500/25',
      category: 'cctv',
      categoryLabel: 'ระบบกล้อง CCTV',
    },
    {
      id: 'cctv_handover',
      label: 'ตรวจรับมอบงาน CCTV (16:9)',
      shortLabel: '4.1 ส่งมอบ 16:9',
      stepNumber: '4.1',
      count: counts.cctvHandover,
      icon: ShieldCheck,
      accentColor: 'text-emerald-400',
      activeBg: 'from-emerald-600 to-teal-600 shadow-emerald-500/25',
      category: 'cctv',
      categoryLabel: 'ระบบกล้อง CCTV',
    },
    {
      id: 'recorder',
      label: 'เครื่องบันทึก NVR / DVR',
      shortLabel: '5. NVR/DVR',
      stepNumber: '5',
      count: counts.recorder,
      icon: Server,
      accentColor: 'text-violet-400',
      activeBg: 'from-violet-600 to-purple-600 shadow-violet-500/25',
      category: 'cctv',
      categoryLabel: 'ระบบกล้อง CCTV',
    },

    // 4. Security & Fire
    {
      id: 'access_control',
      label: 'ระบบ Access Control ประตู',
      shortLabel: '6. Access Control',
      stepNumber: '6',
      count: counts.accessControl,
      icon: KeyRound,
      accentColor: 'text-amber-400',
      activeBg: 'from-amber-600 to-orange-600 shadow-amber-500/25',
      category: 'security',
      categoryLabel: 'ระบบความปลอดภัย',
    },
    {
      id: 'access_control_handover',
      label: 'ตรวจรับมอบ Access Control',
      shortLabel: '6.1 ส่งมอบ Access',
      stepNumber: '6.1',
      count: counts.accessControlHandover,
      icon: ShieldCheck,
      accentColor: 'text-amber-400',
      activeBg: 'from-orange-600 to-amber-600 shadow-orange-500/25',
      category: 'security',
      categoryLabel: 'ระบบความปลอดภัย',
    },
    {
      id: 'fire_alarm',
      label: 'ระบบแจ้งเหตุเพลิงไหม้ Fire Alarm',
      shortLabel: '7. Fire Alarm',
      stepNumber: '7',
      count: counts.fireAlarm,
      icon: Flame,
      accentColor: 'text-rose-400',
      activeBg: 'from-rose-600 to-red-600 shadow-rose-500/25',
      category: 'security',
      categoryLabel: 'ระบบความปลอดภัย',
    },
  ];

  const currentActiveTabObj = tabs.find((t) => t.id === activeTab) || tabs[0];

  // Auto-sync category filter with active tab when active tab changes externally
  useEffect(() => {
    if (selectedCategory !== 'all' && currentActiveTabObj.category !== selectedCategory) {
      // keep user filter unless they want to see the active tab
    }
  }, [activeTab]);

  const displayedTabs = selectedCategory === 'all'
    ? tabs
    : tabs.filter((t) => t.category === selectedCategory);

  const categories = [
    { key: 'all' as CategoryKey, label: 'ทั้งหมด (All Modules)', count: tabs.length },
    {
      key: 'overview' as CategoryKey,
      label: 'ภาพรวม & ทะเบียน',
      count: tabs.filter((t) => t.category === 'overview').length,
    },
    {
      key: 'network' as CategoryKey,
      label: 'โครงข่าย & IP',
      count: tabs.filter((t) => t.category === 'network').length,
    },
    {
      key: 'cctv' as CategoryKey,
      label: 'กล้อง CCTV & บันทึก',
      count: tabs.filter((t) => t.category === 'cctv').length,
    },
    {
      key: 'security' as CategoryKey,
      label: 'Access Control & Fire Alarm',
      count: tabs.filter((t) => t.category === 'security').length,
    },
  ];

  const checkScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 5);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 5);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [displayedTabs]);

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === 'left' ? -280 : 280;
      scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      setTimeout(checkScroll, 300);
    }
  };

  // Sister tabs in current category for quick direct jump
  const sisterTabs = tabs.filter((t) => t.category === currentActiveTabObj.category);

  return (
    <div className="space-y-2.5 mb-6">
      {/* Category Bar & Quick Switcher Strip */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl p-2.5 border border-slate-200/90 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-500 mr-1.5 shrink-0 pl-1">
            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-500" />
            <span>หมวดหมู่:</span>
          </div>

          {categories.map((cat) => {
            const isCatActive = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                  isCatActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums font-mono ${
                    isCatActive ? 'bg-slate-800 text-slate-200' : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Breadcrumb indicator showing current location & sister navigation */}
        <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 pl-2 border-l border-slate-200 shrink-0">
          <span className="font-medium text-slate-400">ระบบที่เลือก:</span>
          <span className="font-bold text-slate-900 flex items-center gap-1">
            <currentActiveTabObj.icon className={`w-3.5 h-3.5 ${currentActiveTabObj.accentColor}`} />
            {currentActiveTabObj.label}
          </span>
          {sisterTabs.length > 1 && (
            <div className="flex items-center gap-1 ml-2">
              <span className="text-[11px] text-slate-400">สลับในกลุ่ม:</span>
              {sisterTabs.map((st) => (
                <button
                  key={st.id}
                  onClick={() => setActiveTab(st.id)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-all ${
                    st.id === activeTab
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                  }`}
                  title={st.label}
                >
                  {st.shortLabel}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Navigation Tabs Container */}
      <div className="bg-slate-900/95 rounded-2xl shadow-md border border-slate-800/80 p-2.5 relative">
        {/* Mobile Dropdown View (< sm screens) */}
        <div className="block sm:hidden p-1">
          <div className="flex items-center justify-between gap-2 bg-slate-850 p-2.5 rounded-xl border border-slate-750">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className={`p-2 rounded-lg bg-gradient-to-br ${currentActiveTabObj.activeBg} text-white`}>
                <currentActiveTabObj.icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 block font-mono">
                  {currentActiveTabObj.categoryLabel}
                </span>
                <div className="text-xs font-bold text-white truncate">
                  {currentActiveTabObj.label}
                  {currentActiveTabObj.count !== undefined && (
                    <span className="ml-1.5 px-1.5 py-0.2 bg-white/10 text-slate-200 rounded-full text-[10px] tabular-nums">
                      {currentActiveTabObj.count}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="relative shrink-0">
              <select
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value as TabType)}
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
              >
                <optgroup label="📊 ภาพรวม & ทะเบียน">
                  <option value="dashboard">สรุปภาพรวม (Dashboard)</option>
                  <option value="equipment">1. ข้อมูลอุปกรณ์รวม</option>
                  <option value="documents">9. คลังเอกสารโครงการ (PDF/Word/Excel)</option>
                </optgroup>
                <optgroup label="🌐 โครงข่าย & IP">
                  <option value="vlan">2. ช่วง IP & VLAN</option>
                  <option value="ip">3. ตั้งค่า IP address</option>
                  <option value="network_switch">8. Network Switch</option>
                </optgroup>
                <optgroup label="📹 ระบบกล้อง CCTV">
                  <option value="cctv">4. กล้อง CCTV</option>
                  <option value="cctv_handover">4.1 ส่งมอบงาน CCTV (16:9)</option>
                  <option value="recorder">5. เครื่องบันทึก NVR/DVR</option>
                </optgroup>
                <optgroup label="🛡️ ระบบความปลอดภัย & เตือนภัย">
                  <option value="access_control">6. Access Control</option>
                  <option value="access_control_handover">6.1 ส่งมอบ Access Control</option>
                  <option value="fire_alarm">7. Fire Alarm</option>
                </optgroup>
              </select>
              <div className="px-3 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md">
                <span>เลือกเมนู</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>

        {/* Desktop & Tablet Navigation Ribbon (>= sm screens) */}
        <div className="hidden sm:block relative group">
          {/* Left Scroll Button */}
          {canScrollLeft && (
            <button
              onClick={() => handleScroll('left')}
              className="absolute left-1 top-1/2 -translate-y-1/2 z-20 w-8 h-8 bg-slate-900/95 text-slate-200 hover:text-white rounded-full shadow-xl border border-slate-700 flex items-center justify-center transition-all hover:scale-110 active:scale-95"
              title="เลื่อนซ้าย"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          {/* Right Scroll Button */}
          {canScrollRight && (
            <button
              onClick={() => handleScroll('right')}
              className="absolute right-1 top-1/2 -translate-y-1/2 z-20 w-8 h-8 bg-slate-900/95 text-slate-200 hover:text-white rounded-full shadow-xl border border-slate-700 flex items-center justify-center transition-all hover:scale-110 active:scale-95"
              title="เลื่อนขวา"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          {/* Navigation Track */}
          <div
            ref={scrollContainerRef}
            onScroll={checkScroll}
            className="flex items-center gap-2 overflow-x-auto scrollbar-none scroll-smooth px-1 py-1"
          >
            {displayedTabs.map((tab, idx) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              const showSeparator =
                selectedCategory === 'all' &&
                idx > 0 &&
                displayedTabs[idx - 1].category !== tab.category;

              return (
                <React.Fragment key={tab.id}>
                  {showSeparator && (
                    <div className="h-7 w-px bg-slate-800 mx-1.5 shrink-0" />
                  )}

                  <button
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all shrink-0 relative group/btn ${
                      isActive
                        ? `bg-gradient-to-r ${tab.activeBg} text-white shadow-md border border-white/20 ring-2 ring-blue-400/30`
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 border border-slate-800/70'
                    }`}
                  >
                    <div
                      className={`p-1 rounded-lg ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-800 ' + tab.accentColor
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>

                    <div className="flex flex-col text-left">
                      <span className="whitespace-nowrap leading-tight text-xs">
                        {tab.label}
                      </span>
                      {selectedCategory === 'all' && (
                        <span
                          className={`text-[9px] font-mono leading-none mt-0.5 ${
                            isActive ? 'text-white/80' : 'text-slate-500'
                          }`}
                        >
                          {tab.categoryLabel}
                        </span>
                      )}
                    </div>

                    {tab.count !== undefined && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums font-mono font-bold shrink-0 ${
                          isActive
                            ? 'bg-white/25 text-white'
                            : 'bg-slate-800 text-slate-400 border border-slate-700/60'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

