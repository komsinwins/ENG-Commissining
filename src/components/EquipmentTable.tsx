import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  Camera,
  Image as ImageIcon,
  Eye,
  EyeOff,
  Upload,
  X,
  Barcode,
  Printer,
  Tag,
  SlidersHorizontal,
  Check,
  CheckCircle2,
  MapPin,
  GripVertical,
  ChevronUp,
  ChevronDown,
  ListPlus,
  ArrowUpDown,
  Layers,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import {
  Equipment,
  SystemType,
  CommissionStatus,
  SerialNumberItem,
  EquipmentCatalogOptions,
} from '../types';
import { StorageService } from '../services/storageService';
import {
  EquipmentPhotoFieldKey,
  EquipmentPhotoReportConfig,
  EQUIPMENT_PHOTO_FIELD_OPTIONS,
  DEFAULT_EQUIPMENT_PHOTO_FIELDS,
  loadEquipmentPhotoReportConfig,
  saveEquipmentPhotoReportConfig,
  getPhotoReportSummaryLabel,
  countSelectedPhotoFields,
} from '../services/reportPhotoSettings';
import { EquipmentPhotoInfoBar } from './EquipmentPhotoInfoBar';
import { Modal } from './Modal';
import { SerialNumberManagerModal } from './SerialNumberManagerModal';
import {
  UNSPECIFIED_LOCATION_KEY,
  extractLocationOptions,
  filterEquipmentByLocation,
  groupEquipmentByLocation,
  getLocationLabel,
} from '../utils/equipmentLocation';

interface EquipmentTableProps {
  projectId: string;
  equipmentList: Equipment[];
  onRefresh: () => void;
  onOpenA4Report: (
    filteredEquipment: Equipment[],
    showAssetNumber: boolean,
    showPhotos: boolean,
    options?: {
      initialLocationFilter?: string;
      initialGroupByLocation?: boolean;
    }
  ) => void;
}

const SHOW_ASSET_STORAGE_KEY = 'commissioning_show_asset_number';
const SHOW_PHOTOS_STORAGE_KEY = 'commissioning_show_equipment_photos';
const SHOW_BEFORE_PHOTO_TABLE_STORAGE_KEY = 'commissioning_show_before_photo_in_table';
const GROUP_BY_LOCATION_STORAGE_KEY = 'commissioning_equipment_group_by_location';

export const EquipmentTable: React.FC<EquipmentTableProps> = ({
  projectId,
  equipmentList,
  onRefresh,
  onOpenA4Report,
}) => {
  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDeviceType, setSelectedDeviceType] = useState<string>('ALL');
  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');
  const [selectedLocation, setSelectedLocation] = useState<string>('ALL');
  const [groupByLocation, setGroupByLocation] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(GROUP_BY_LOCATION_STORAGE_KEY);
      return saved !== null ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  // Toggleable 8. Asset Number visibility (persisted)
  const [showAssetNumber, setShowAssetNumber] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SHOW_ASSET_STORAGE_KEY);
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  // Toggleable 6. Before Installation photo column visibility in table (persisted)
  const [showBeforePhotoInTable, setShowBeforePhotoInTable] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SHOW_BEFORE_PHOTO_TABLE_STORAGE_KEY);
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  // Toggleable report photos visibility & before/after + field selection (persisted)
  const [showPhotosInReport, setShowPhotosInReport] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SHOW_PHOTOS_STORAGE_KEY);
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });
  const [photoReportConfig, setPhotoReportConfig] = useState<EquipmentPhotoReportConfig>(
    loadEquipmentPhotoReportConfig
  );
  const [isPhotoReportModalOpen, setIsPhotoReportModalOpen] = useState(false);

  const updatePhotoReportConfig = (next: EquipmentPhotoReportConfig) => {
    setPhotoReportConfig(next);
    saveEquipmentPhotoReportConfig(next);
    const hasAnyPhotoEnabled = next.showBeforePhoto || next.showAfterPhoto;
    setShowPhotosInReport(hasAnyPhotoEnabled);
  };

  const handleTogglePhotoTypeInConfig = (key: 'showBeforePhoto' | 'showAfterPhoto') => {
    const next: EquipmentPhotoReportConfig = {
      ...photoReportConfig,
      [key]: !photoReportConfig[key],
    };
    updatePhotoReportConfig(next);
  };

  const handleTogglePhotoFieldInConfig = (fieldKey: EquipmentPhotoFieldKey) => {
    const next: EquipmentPhotoReportConfig = {
      ...photoReportConfig,
      fields: {
        ...photoReportConfig.fields,
        [fieldKey]: !photoReportConfig.fields[fieldKey],
      },
    };
    setPhotoReportConfig(next);
    saveEquipmentPhotoReportConfig(next);
  };

  // Editable Catalog Options (1. ประเภทอุปกรณ์ & 2. ยี่ห้ออุปกรณ์)
  const [catalog, setCatalog] = useState<EquipmentCatalogOptions>(() =>
    StorageService.getEquipmentCatalog()
  );
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);
  const [newTypeInput, setNewTypeInput] = useState('');
  const [newBrandInput, setNewBrandInput] = useState('');

  // Inline quick add/delete toggles inside Add/Edit Equipment Modal
  const [showInlineTypeManager, setShowInlineTypeManager] = useState(false);
  const [showInlineBrandManager, setShowInlineBrandManager] = useState(false);
  const [inlineTypeInput, setInlineTypeInput] = useState('');
  const [inlineBrandInput, setInlineBrandInput] = useState('');

  // Modals & Row Actions
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Equipment | null>(null);
  const [viewingPhotoItem, setViewingPhotoItem] = useState<Equipment | null>(null);
  const [isSerialPoolOpen, setIsSerialPoolOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [inlineEditingDetailsId, setInlineEditingDetailsId] = useState<string | null>(null);
  const [inlineDetailsDraft, setInlineDetailsDraft] = useState<string>('');
  const [inlineEditingAreaId, setInlineEditingAreaId] = useState<string | null>(null);
  const [inlineAreaDraft, setInlineAreaDraft] = useState<string>('');

  // Row Reorder & Insert States
  const [targetPosition, setTargetPosition] = useState<number>(1);
  const [insertContext, setInsertContext] = useState<{
    anchorRow: number;
    anchorLabel: string;
  } | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [dragOverPosition, setDragOverPosition] = useState<'above' | 'below' | null>(null);
  const [movingRowId, setMovingRowId] = useState<string | null>(null);
  const [moveRowDraft, setMoveRowDraft] = useState<string>('');
  const [recentlyMovedId, setRecentlyMovedId] = useState<string | null>(null);
  const movedFlashTimerRef = useRef<number | null>(null);

  // Multi-item (same product, different S/N) batch add states
  const [addMode, setAddMode] = useState<'single' | 'batch'>('single');
  const [batchSerialText, setBatchSerialText] = useState<string>('');
  const [batchAssetMode, setBatchAssetMode] = useState<'none' | 'auto' | 'list'>('none');
  const [batchAssetStart, setBatchAssetStart] = useState<string>('');
  const [batchAssetText, setBatchAssetText] = useState<string>('');
  const [showPoolBatchPicker, setShowPoolBatchPicker] = useState<boolean>(false);
  const [selectedPoolSerials, setSelectedPoolSerials] = useState<string[]>([]);
  const [showSeqGenerator, setShowSeqGenerator] = useState<boolean>(false);
  const [seqPrefix, setSeqPrefix] = useState<string>('SN-');
  const [seqStart, setSeqStart] = useState<number>(1);
  const [seqPad, setSeqPad] = useState<number>(3);
  const [seqQty, setSeqQty] = useState<number>(5);
  const [batchFormError, setBatchFormError] = useState<string>('');

  useEffect(() => {
    return () => {
      if (movedFlashTimerRef.current) {
        window.clearTimeout(movedFlashTimerRef.current);
      }
    };
  }, []);

  const flashMovedRow = (id: string) => {
    if (movedFlashTimerRef.current) {
      window.clearTimeout(movedFlashTimerRef.current);
    }
    setRecentlyMovedId(id);
    movedFlashTimerRef.current = window.setTimeout(() => {
      setRecentlyMovedId(null);
    }, 1200);
  };

  useEffect(() => {
    try {
      localStorage.setItem(SHOW_ASSET_STORAGE_KEY, JSON.stringify(showAssetNumber));
    } catch {
      // ignore localStorage errors
    }
  }, [showAssetNumber]);

  useEffect(() => {
    try {
      localStorage.setItem(SHOW_PHOTOS_STORAGE_KEY, JSON.stringify(showPhotosInReport));
    } catch {
      // ignore localStorage errors
    }
  }, [showPhotosInReport]);

  useEffect(() => {
    try {
      localStorage.setItem(
        SHOW_BEFORE_PHOTO_TABLE_STORAGE_KEY,
        JSON.stringify(showBeforePhotoInTable)
      );
    } catch {
      // ignore localStorage errors
    }
  }, [showBeforePhotoInTable]);

  useEffect(() => {
    try {
      localStorage.setItem(GROUP_BY_LOCATION_STORAGE_KEY, JSON.stringify(groupByLocation));
    } catch {
      // ignore localStorage errors
    }
  }, [groupByLocation]);

  // Reload catalog whenever equipmentList refreshes (e.g. after Firebase pull)
  useEffect(() => {
    setCatalog(StorageService.getEquipmentCatalog());
  }, [equipmentList]);

  // Serial Number Pool Data
  const allSerialsInPool = StorageService.getSerialNumbers(projectId);
  const availableSerialsInPool = allSerialsInPool.filter((s) => s.status === 'Available');

  const [form, setForm] = useState<Partial<Equipment>>({
    systemType: 'CCTV',
    deviceType: '',
    brand: '',
    model: '',
    details: '',
    serialNumber: '',
    beforeImage: '',
    afterImage: '',
    assetNumber: '',
    installationArea: '',
    location: '',
    status: 'Pending',
    notes: '',
  });

  // Combine catalog options with any existing values in the current equipmentList so filters always show all used options
  const filterTypeOptions = useMemo(() => {
    const set = new Set<string>(catalog.deviceTypes);
    equipmentList.forEach((e) => {
      if (e.deviceType?.trim()) set.add(e.deviceType.trim());
    });
    return Array.from(set);
  }, [catalog.deviceTypes, equipmentList]);

  const filterBrandOptions = useMemo(() => {
    const set = new Set<string>(catalog.brands);
    equipmentList.forEach((e) => {
      if (e.brand?.trim()) set.add(e.brand.trim());
    });
    return Array.from(set);
  }, [catalog.brands, equipmentList]);

  const existingInstallationAreas = useMemo(() => {
    const set = new Set<string>();
    equipmentList.forEach((e) => {
      const area = (e.installationArea || '').trim();
      if (area) set.add(area);
    });
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, 'th', { numeric: true, sensitivity: 'base' })
    );
  }, [equipmentList]);

  const projectIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    equipmentList.forEach((eq, idx) => {
      map.set(eq.id, idx);
    });
    return map;
  }, [equipmentList]);

  const isFiltered =
    searchTerm.trim() !== '' ||
    selectedDeviceType !== 'ALL' ||
    selectedBrand !== 'ALL' ||
    selectedLocation !== 'ALL' ||
    groupByLocation;

  // Filtered by search/type/brand (before installation location filter)
  const baseFilteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return equipmentList.filter((item) => {
      const matchSearch =
        !query ||
        item.deviceType.toLowerCase().includes(query) ||
        item.brand.toLowerCase().includes(query) ||
        item.model.toLowerCase().includes(query) ||
        (item.details && item.details.toLowerCase().includes(query)) ||
        item.serialNumber.toLowerCase().includes(query) ||
        (item.assetNumber && item.assetNumber.toLowerCase().includes(query)) ||
        (item.installationArea && item.installationArea.toLowerCase().includes(query)) ||
        (item.location && item.location.toLowerCase().includes(query)) ||
        (item.notes && item.notes.toLowerCase().includes(query));

      const matchType =
        selectedDeviceType === 'ALL' || item.deviceType === selectedDeviceType;
      const matchBrand = selectedBrand === 'ALL' || item.brand === selectedBrand;

      return matchSearch && matchType && matchBrand;
    });
  }, [equipmentList, searchTerm, selectedDeviceType, selectedBrand]);

  const locationOptions = useMemo(
    () => extractLocationOptions(baseFilteredItems),
    [baseFilteredItems]
  );

  // Reset selectedLocation if it no longer exists under active filters/project
  useEffect(() => {
    if (
      selectedLocation !== 'ALL' &&
      !locationOptions.some((opt) => opt.key === selectedLocation)
    ) {
      setSelectedLocation('ALL');
    }
  }, [selectedLocation, locationOptions]);

  const filteredItems = useMemo(
    () => filterEquipmentByLocation(baseFilteredItems, selectedLocation),
    [baseFilteredItems, selectedLocation]
  );

  const groupedByLocation = useMemo(
    () => groupEquipmentByLocation(filteredItems),
    [filteredItems]
  );

  const displayedOrderItems = useMemo(() => {
    if (!groupByLocation) return filteredItems;
    return groupedByLocation.flatMap((g) => g.items);
  }, [groupByLocation, filteredItems, groupedByLocation]);

  // Catalog CRUD handlers
  const handleAddTypeOption = (rawValue: string, selectInForm = false) => {
    const trimmed = rawValue.trim();
    if (!trimmed) return;
    const updated = StorageService.addEquipmentTypeOption(trimmed);
    setCatalog(updated);
    if (selectInForm) {
      setForm((prev) => ({ ...prev, deviceType: trimmed }));
    }
  };

  const handleRemoveTypeOption = (typeName: string) => {
    const updated = StorageService.removeEquipmentTypeOption(typeName);
    setCatalog(updated);
    if (selectedDeviceType === typeName) {
      setSelectedDeviceType('ALL');
    }
  };

  const handleAddBrandOption = (rawValue: string, selectInForm = false) => {
    const trimmed = rawValue.trim();
    if (!trimmed) return;
    const updated = StorageService.addEquipmentBrandOption(trimmed);
    setCatalog(updated);
    if (selectInForm) {
      setForm((prev) => ({ ...prev, brand: trimmed }));
    }
  };

  const handleRemoveBrandOption = (brandName: string) => {
    const updated = StorageService.removeEquipmentBrandOption(brandName);
    setCatalog(updated);
    if (selectedBrand === brandName) {
      setSelectedBrand('ALL');
    }
  };

  const parsedBatchSerials = useMemo(() => {
    return batchSerialText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }, [batchSerialText]);

  const batchDuplicateCount = useMemo(() => {
    const seen = new Set<string>();
    let dups = 0;
    parsedBatchSerials.forEach((sn) => {
      const key = sn.toLowerCase();
      if (seen.has(key)) dups += 1;
      else seen.add(key);
    });
    return dups;
  }, [parsedBatchSerials]);

  const batchExistingInTableCount = useMemo(() => {
    const existingSet = new Set(
      equipmentList
        .map((e) => e.serialNumber?.trim().toLowerCase())
        .filter((s): s is string => Boolean(s))
    );
    return parsedBatchSerials.filter((sn) => existingSet.has(sn.toLowerCase())).length;
  }, [parsedBatchSerials, equipmentList]);

  const parsedBatchAssetLines = useMemo(() => {
    return batchAssetText
      .split(/\n+/)
      .map((s) => s.trim());
  }, [batchAssetText]);

  const resolveBatchAssetNumber = (index: number): string => {
    if (batchAssetMode === 'none') return '';
    if (batchAssetMode === 'list') {
      return parsedBatchAssetLines[index] || '';
    }
    const base = batchAssetStart.trim();
    if (!base) return '';
    const match = base.match(/^(.*?)(\d+)$/);
    if (match) {
      const [, prefix, numStr] = match;
      const nextNum = parseInt(numStr, 10) + index;
      return `${prefix}${String(nextNum).padStart(numStr.length, '0')}`;
    }
    return `${base}-${String(index + 1).padStart(3, '0')}`;
  };

  const resetBatchInputs = () => {
    setBatchSerialText('');
    setBatchAssetMode('none');
    setBatchAssetStart('');
    setBatchAssetText('');
    setShowPoolBatchPicker(false);
    setSelectedPoolSerials([]);
    setShowSeqGenerator(false);
    setBatchFormError('');
  };

  const handleDeduplicateBatchSerials = () => {
    const seen = new Set<string>();
    const unique: string[] = [];
    parsedBatchSerials.forEach((sn) => {
      const key = sn.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(sn);
      }
    });
    setBatchSerialText(unique.join('\n'));
  };

  const handleGenerateSequenceSerials = () => {
    const safeQty = Math.max(1, Math.min(200, Number(seqQty) || 1));
    const safeStart = Math.max(0, Number(seqStart) || 0);
    const safePad = Math.max(1, Math.min(8, Number(seqPad) || 1));
    const prefix = seqPrefix;
    const generated: string[] = [];
    for (let i = 0; i < safeQty; i++) {
      generated.push(`${prefix}${String(safeStart + i).padStart(safePad, '0')}`);
    }
    setBatchSerialText((prev) => {
      const trimmed = prev.trim();
      return trimmed ? `${trimmed}\n${generated.join('\n')}` : generated.join('\n');
    });
    setBatchFormError('');
  };

  const handleAppendSelectedPoolSerials = () => {
    if (selectedPoolSerials.length === 0) return;
    const existingKeys = new Set(parsedBatchSerials.map((s) => s.toLowerCase()));
    const toAppend = selectedPoolSerials.filter((sn) => !existingKeys.has(sn.toLowerCase()));
    if (toAppend.length > 0) {
      setBatchSerialText((prev) => {
        const trimmed = prev.trim();
        return trimmed ? `${trimmed}\n${toAppend.join('\n')}` : toAppend.join('\n');
      });
    }
    // Auto-fill brand/model/systemType if empty using first selected pool record
    const firstMatch = availableSerialsInPool.find((s) => s.serialNumber === selectedPoolSerials[0]);
    if (firstMatch) {
      if (firstMatch.brand) {
        const updated = StorageService.addEquipmentBrandOption(firstMatch.brand);
        setCatalog(updated);
      }
      setForm((prev) => ({
        ...prev,
        brand: prev.brand || firstMatch.brand || '',
        model: prev.model || firstMatch.model || '',
        systemType: (firstMatch.systemType as SystemType) || prev.systemType || 'CCTV',
      }));
    }
    setSelectedPoolSerials([]);
    setShowPoolBatchPicker(false);
    setBatchFormError('');
  };

  const handleSelectSerialFromPool = (serialItem: SerialNumberItem) => {
    if (serialItem.brand) {
      const updated = StorageService.addEquipmentBrandOption(serialItem.brand);
      setCatalog(updated);
    }
    if (!editingItem && addMode === 'batch') {
      setBatchSerialText((prev) => {
        const existing = prev
          .split(/[\n,;]+/)
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        if (existing.includes(serialItem.serialNumber.toLowerCase())) return prev;
        const trimmed = prev.trim();
        return trimmed ? `${trimmed}\n${serialItem.serialNumber}` : serialItem.serialNumber;
      });
      setForm((prev) => ({
        ...prev,
        brand: prev.brand || serialItem.brand || '',
        model: prev.model || serialItem.model || '',
        systemType: (serialItem.systemType as SystemType) || prev.systemType || 'CCTV',
      }));
      setBatchFormError('');
      return;
    }
    setForm((prev) => ({
      ...prev,
      serialNumber: serialItem.serialNumber,
      brand: prev.brand || serialItem.brand || '',
      model: prev.model || serialItem.model || '',
      systemType: (serialItem.systemType as SystemType) || prev.systemType || 'CCTV',
    }));
  };

  const handleOpenAdd = (initialMode: 'single' | 'batch' = 'single') => {
    const latestCatalog = StorageService.getEquipmentCatalog();
    setCatalog(latestCatalog);
    setEditingItem(null);
    setInsertContext(null);
    setAddMode(initialMode);
    resetBatchInputs();
    setTargetPosition(equipmentList.length + 1);
    setShowInlineTypeManager(false);
    setShowInlineBrandManager(false);
    setInlineTypeInput('');
    setInlineBrandInput('');
    setForm({
      systemType: 'CCTV',
      deviceType: latestCatalog.deviceTypes[0] || '',
      brand: latestCatalog.brands[0] || '',
      model: '',
      details: '',
      serialNumber: '',
      beforeImage: '',
      afterImage: '',
      assetNumber: '',
      installationArea:
        selectedLocation !== 'ALL' && selectedLocation !== UNSPECIFIED_LOCATION_KEY
          ? selectedLocation
          : '',
      location: '',
      status: 'Pending',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenInsertAt = (anchorItem: Equipment) => {
    const latestCatalog = StorageService.getEquipmentCatalog();
    const anchorIdx = projectIndexMap.get(anchorItem.id) ?? equipmentList.length - 1;
    setCatalog(latestCatalog);
    setEditingItem(null);
    setAddMode('single');
    resetBatchInputs();
    setInsertContext({
      anchorRow: anchorIdx + 1,
      anchorLabel: anchorItem.deviceType || anchorItem.brand || `ลำดับที่ ${anchorIdx + 1}`,
    });
    setTargetPosition(anchorIdx + 2);
    setShowInlineTypeManager(false);
    setShowInlineBrandManager(false);
    setInlineTypeInput('');
    setInlineBrandInput('');
    setForm({
      systemType: anchorItem.systemType || 'CCTV',
      deviceType: latestCatalog.deviceTypes[0] || '',
      brand: latestCatalog.brands[0] || '',
      model: '',
      details: '',
      serialNumber: '',
      beforeImage: '',
      afterImage: '',
      assetNumber: '',
      installationArea: anchorItem.installationArea || '',
      location: '',
      status: 'Pending',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleMoveRowByStep = (
    item: Equipment,
    direction: 'up' | 'down',
    visibleIndex: number
  ) => {
    const realIdx = projectIndexMap.get(item.id);
    if (realIdx === undefined) return;

    let targetIdx: number;
    if (isFiltered) {
      const neighbor =
        direction === 'up'
          ? displayedOrderItems[visibleIndex - 1]
          : displayedOrderItems[visibleIndex + 1];
      if (!neighbor) return;
      const neighborRealIdx = projectIndexMap.get(neighbor.id);
      if (neighborRealIdx === undefined) return;
      targetIdx = neighborRealIdx;
    } else {
      targetIdx = direction === 'up' ? realIdx - 1 : realIdx + 1;
    }

    if (targetIdx < 0 || targetIdx >= equipmentList.length || targetIdx === realIdx) return;
    StorageService.reorderEquipment(projectId, item.id, targetIdx);
    flashMovedRow(item.id);
    onRefresh();
  };

  const handleStartJumpPosition = (item: Equipment) => {
    const realIdx = projectIndexMap.get(item.id);
    if (realIdx === undefined) return;
    setMovingRowId(item.id);
    setMoveRowDraft(String(realIdx + 1));
  };

  const handleCommitJumpPosition = (item: Equipment) => {
    const parsed = parseInt(moveRowDraft.trim(), 10);
    setMovingRowId(null);
    setMoveRowDraft('');
    if (Number.isNaN(parsed) || equipmentList.length <= 1) return;
    const clampedTarget = Math.max(1, Math.min(parsed, equipmentList.length)) - 1;
    const currentIdx = projectIndexMap.get(item.id);
    if (currentIdx === undefined || currentIdx === clampedTarget) return;
    StorageService.reorderEquipment(projectId, item.id, clampedTarget);
    flashMovedRow(item.id);
    onRefresh();
  };

  const handleRowDragStart = (e: React.DragEvent<HTMLTableRowElement>, item: Equipment) => {
    setDraggedId(item.id);
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', item.id);
    } catch {
      // ignore drag dataTransfer restrictions
    }
  };

  const handleRowDragOver = (e: React.DragEvent<HTMLTableRowElement>, targetItem: Equipment) => {
    if (!draggedId || draggedId === targetItem.id) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const midpoint = rect.top + rect.height / 2;
    const pos: 'above' | 'below' = e.clientY < midpoint ? 'above' : 'below';
    if (dragOverId !== targetItem.id || dragOverPosition !== pos) {
      setDragOverId(targetItem.id);
      setDragOverPosition(pos);
    }
  };

  const handleRowDrop = (e: React.DragEvent<HTMLTableRowElement>, targetItem: Equipment) => {
    e.preventDefault();
    const sourceId = draggedId;
    const dropPos = dragOverPosition || 'below';
    setDraggedId(null);
    setDragOverId(null);
    setDragOverPosition(null);

    if (!sourceId || sourceId === targetItem.id) return;
    const fromRealIdx = projectIndexMap.get(sourceId);
    const targetRealIdx = projectIndexMap.get(targetItem.id);
    if (fromRealIdx === undefined || targetRealIdx === undefined) return;

    let finalIdx: number;
    if (dropPos === 'above') {
      finalIdx = fromRealIdx < targetRealIdx ? targetRealIdx - 1 : targetRealIdx;
    } else {
      finalIdx = fromRealIdx < targetRealIdx ? targetRealIdx : targetRealIdx + 1;
    }

    if (finalIdx === fromRealIdx) return;
    StorageService.reorderEquipment(projectId, sourceId, finalIdx);
    flashMovedRow(sourceId);
    onRefresh();
  };

  const handleRowDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
    setDragOverPosition(null);
  };

  const getDisplayDetails = (item: Equipment): string =>
    item.details !== undefined ? item.details : item.notes || '';

  const handleStartInlineDetailsEdit = (item: Equipment) => {
    setInlineEditingDetailsId(item.id);
    setInlineDetailsDraft(getDisplayDetails(item));
  };

  const handleCancelInlineDetails = () => {
    setInlineEditingDetailsId(null);
    setInlineDetailsDraft('');
  };

  const handleSaveInlineDetails = (item: Equipment) => {
    const trimmed = inlineDetailsDraft.trim();
    const updatedItem: Equipment = {
      ...item,
      details: trimmed,
      notes: trimmed ? item.notes || '' : '',
    };
    StorageService.saveEquipment(updatedItem);
    setInlineEditingDetailsId(null);
    setInlineDetailsDraft('');
    onRefresh();
  };

  const handleStartInlineAreaEdit = (item: Equipment) => {
    setInlineEditingAreaId(item.id);
    setInlineAreaDraft(item.installationArea || '');
  };

  const handleCancelInlineArea = () => {
    setInlineEditingAreaId(null);
    setInlineAreaDraft('');
  };

  const handleSaveInlineArea = (item: Equipment, overrideValue?: string) => {
    const raw = overrideValue !== undefined ? overrideValue : inlineAreaDraft;
    const updatedItem: Equipment = {
      ...item,
      installationArea: raw.trim(),
    };
    StorageService.saveEquipment(updatedItem);
    setInlineEditingAreaId(null);
    setInlineAreaDraft('');
    onRefresh();
  };

  const handleOpenEdit = (item: Equipment) => {
    const currentIdx = projectIndexMap.get(item.id) ?? 0;
    setCatalog(StorageService.getEquipmentCatalog());
    setEditingItem(item);
    setAddMode('single');
    resetBatchInputs();
    setInsertContext(null);
    setTargetPosition(currentIdx + 1);
    setShowInlineTypeManager(false);
    setShowInlineBrandManager(false);
    setInlineTypeInput('');
    setInlineBrandInput('');
    setForm({
      ...item,
      details: getDisplayDetails(item),
      assetNumber: item.assetNumber || '',
      installationArea: item.installationArea || '',
    });
    setIsModalOpen(true);
  };

  // High-clarity image compression (1024x768 @ 0.84 JPEG) with safe fallback for crisp A4 portrait print output
  const compressImageFile = (file: File, onDone: (dataUrl: string) => void) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = typeof event.target?.result === 'string' ? event.target.result : '';
      if (!rawDataUrl) return;
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1024;
          const MAX_HEIGHT = 768;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height = Math.round((height * MAX_WIDTH) / width);
              width = MAX_WIDTH;
            }
          } else if (height > MAX_HEIGHT) {
            width = Math.round((width * MAX_HEIGHT) / height);
            height = MAX_HEIGHT;
          }

          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.84);
            onDone(compressedDataUrl);
          } else {
            onDone(rawDataUrl);
          }
        } catch {
          onDone(rawDataUrl);
        }
      };
      img.onerror = () => {
        onDone(rawDataUrl);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'beforeImage' | 'afterImage'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressImageFile(file, (dataUrl) => {
      setForm((prev) => ({ ...prev, [field]: dataUrl }));
    });
    e.target.value = '';
  };

  const handleQuickRowImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    item: Equipment,
    field: 'beforeImage' | 'afterImage'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressImageFile(file, (dataUrl) => {
      const updatedItem: Equipment = {
        ...item,
        [field]: dataUrl,
      };
      StorageService.saveEquipment(updatedItem);
      void StorageService.flushAllToDurableStorage();
      onRefresh();
    });
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.deviceType?.trim() || !form.brand?.trim()) return;

    const cleanType = form.deviceType.trim();
    const cleanBrand = form.brand.trim();
    const cleanedDetails = form.details?.trim() || '';
    const desiredIndex = Math.max(0, targetPosition - 1);

    // Batch mode: create multiple identical equipment rows differing by Serial Number (and optional Asset Number)
    if (!editingItem && addMode === 'batch') {
      if (parsedBatchSerials.length === 0) {
        setBatchFormError('กรุณากรอกหรือเลือกหมายเลขซีเรียลนัมเบอร์อย่างน้อย 1 รายการ');
        return;
      }

      StorageService.addEquipmentTypeOption(cleanType);
      const updatedCatalog = StorageService.addEquipmentBrandOption(cleanBrand);
      setCatalog(updatedCatalog);

      const baseTimestamp = Date.now();
      const batchItems: Equipment[] = parsedBatchSerials.map((sn, idx) => ({
        id: `eq-${baseTimestamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        projectId,
        systemType: (form.systemType as SystemType) || 'CCTV',
        deviceType: cleanType,
        brand: cleanBrand,
        model: form.model?.trim() || '',
        details: cleanedDetails,
        serialNumber: sn,
        beforeImage: form.beforeImage || '',
        afterImage: form.afterImage || '',
        assetNumber: resolveBatchAssetNumber(idx),
        installationArea: form.installationArea?.trim() || '',
        location: form.location?.trim() || '',
        status: (form.status as CommissionStatus) || 'Pending',
        notes: cleanedDetails ? form.notes?.trim() || '' : '',
      }));

      StorageService.insertEquipmentBatchAt(projectId, batchItems, desiredIndex);
      batchItems.forEach((eq) => {
        if (eq.serialNumber) {
          StorageService.assignSerialToEquipment(
            projectId,
            eq.serialNumber,
            eq.id,
            eq.deviceType
          );
        }
      });

      setIsModalOpen(false);
      setInsertContext(null);
      resetBatchInputs();
      if (batchItems[0]) {
        flashMovedRow(batchItems[0].id);
      }
      onRefresh();
      return;
    }

    // Ensure selected type & brand stay registered in catalog
    StorageService.addEquipmentTypeOption(cleanType);
    const updatedCatalog = StorageService.addEquipmentBrandOption(cleanBrand);
    setCatalog(updatedCatalog);

    const newItem: Equipment = {
      id: editingItem ? editingItem.id : `eq-${Date.now()}`,
      projectId,
      systemType: (form.systemType as SystemType) || 'CCTV',
      deviceType: cleanType,
      brand: cleanBrand,
      model: form.model?.trim() || '',
      details: cleanedDetails,
      serialNumber: form.serialNumber?.trim() || '',
      beforeImage: form.beforeImage || '',
      afterImage: form.afterImage || '',
      assetNumber: form.assetNumber?.trim() || '',
      installationArea: form.installationArea?.trim() || '',
      location: form.location?.trim() || '',
      status: (form.status as CommissionStatus) || 'Pending',
      notes: cleanedDetails ? form.notes?.trim() || '' : '',
    };

    StorageService.insertEquipmentAt(projectId, newItem, desiredIndex);
    if (newItem.serialNumber) {
      StorageService.assignSerialToEquipment(
        projectId,
        newItem.serialNumber,
        newItem.id,
        newItem.deviceType
      );
    }
    setIsModalOpen(false);
    setInsertContext(null);
    flashMovedRow(newItem.id);
    onRefresh();
  };

  const handleConfirmDelete = (item: Equipment) => {
    if (item.serialNumber) {
      StorageService.unassignSerialFromEquipment(projectId, item.serialNumber);
    }
    StorageService.deleteEquipment(item.id);
    setPendingDeleteId(null);
    onRefresh();
  };

  const handleExportCSV = () => {
    const headers = [
      'ลำดับ',
      '1. ประเภทอุปกรณ์',
      '2. ยี่ห้ออุปกรณ์',
      '3. รุ่นอุปกรณ์',
      '4. รายละเอียดอุปกรณ์',
      '5. หมายเลขซีเรียลนัมเบอร์',
      'พื้นที่ติดตั้ง',
      'ตำแหน่งจุดติดตั้ง',
      ...(showBeforePhotoInTable ? ['6. รูปอุปกรณ์ก่อนการติดตั้ง'] : []),
      '7. รูปอุปกรณ์หลังการติดตั้ง',
      ...(showAssetNumber ? ['8. หมายเลขครุภัณฑ์'] : []),
    ];

    const rows = displayedOrderItems.map((item, idx) => [
      idx + 1,
      item.deviceType,
      item.brand,
      item.model,
      getDisplayDetails(item),
      item.serialNumber,
      item.installationArea || '-',
      item.location || '-',
      ...(showBeforePhotoInTable ? [item.beforeImage ? 'มีรูปภาพ' : 'ไม่มี'] : []),
      item.afterImage ? 'มีรูปภาพ' : 'ไม่มี',
      ...(showAssetNumber ? [item.assetNumber || '-'] : []),
    ]);

    const filePrefix =
      selectedLocation !== 'ALL'
        ? `project_equipment_${getLocationLabel(selectedLocation).replace(/\s+/g, '_')}`
        : 'project_equipment_products';
    StorageService.exportTableToCSV(filePrefix, headers, rows);
  };

  // Ensure form select always includes the currently selected value even if removed from catalog
  const formTypeOptions = useMemo(() => {
    const list = [...catalog.deviceTypes];
    if (form.deviceType && !list.includes(form.deviceType)) {
      list.unshift(form.deviceType);
    }
    return list;
  }, [catalog.deviceTypes, form.deviceType]);

  const formBrandOptions = useMemo(() => {
    const list = [...catalog.brands];
    if (form.brand && !list.includes(form.brand)) {
      list.unshift(form.brand);
    }
    return list;
  }, [catalog.brands, form.brand]);

  const totalColsCount = 10 + (showBeforePhotoInTable ? 1 : 0) + (showAssetNumber ? 1 : 0);

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="bg-white border border-blue-100/90 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_2px_10px_-6px_rgba(37,99,235,0.08)]">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-heading font-semibold text-slate-900">
              ตารางข้อมูลอุปกรณ์สินค้าในโครงการ
            </h2>
            <span className="text-xs font-mono font-medium text-blue-600 tabular-nums">
              {filteredItems.length} รายการ
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            จัดการรายการอุปกรณ์ รูปภาพก่อน-หลังติดตั้ง ตำแหน่งจุดติดตั้ง · ลากไอคอน ⋮⋮ กด ↑↓ หรือคลิกเลขลำดับเพื่อย้ายแถว และกดแทรกเพื่อเพิ่มคั่นรายการได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Toggle 6. Before Installation Photo Column */}
          <button
            type="button"
            onClick={() => setShowBeforePhotoInTable((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              showBeforePhotoInTable
                ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100/80'
                : 'bg-white text-slate-500 border-slate-200/90 hover:bg-slate-50 hover:text-slate-800'
            }`}
            title="แสดงหรือซ่อนช่องรูปก่อนติดตั้งในตาราง"
          >
            {showBeforePhotoInTable ? (
              <Eye className="w-3.5 h-3.5 text-blue-600" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>รูปก่อนติดตั้ง: {showBeforePhotoInTable ? 'แสดง' : 'ซ่อน'}</span>
          </button>

          {/* Toggle 8. Asset Number Column */}
          <button
            type="button"
            onClick={() => setShowAssetNumber(!showAssetNumber)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              showAssetNumber
                ? 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100/80'
                : 'bg-white text-slate-500 border-slate-200/90 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            {showAssetNumber ? (
              <Eye className="w-3.5 h-3.5 text-violet-600" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>เลขครุภัณฑ์: {showAssetNumber ? 'แสดง' : 'ซ่อน'}</span>
          </button>

          {/* Configure Report Photos (Before/After + Equipment Info Fields) */}
          <button
            type="button"
            onClick={() => {
              setPhotoReportConfig(loadEquipmentPhotoReportConfig());
              setIsPhotoReportModalOpen(true);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              showPhotosInReport &&
              (photoReportConfig.showBeforePhoto || photoReportConfig.showAfterPhoto)
                ? 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100/80'
                : 'bg-white text-slate-500 border-slate-200/90 hover:bg-slate-50 hover:text-slate-800'
            }`}
            title="ตั้งค่ารูปก่อนติดตั้ง/หลังติดตั้ง และเลือกข้อมูลอุปกรณ์ที่จะแสดงไปกับภาพในรายงาน"
          >
            {showPhotosInReport &&
            (photoReportConfig.showBeforePhoto || photoReportConfig.showAfterPhoto) ? (
              <Camera className="w-3.5 h-3.5 text-sky-600" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>
              รูปในรายงาน: {getPhotoReportSummaryLabel(showPhotosInReport, photoReportConfig)}
            </span>
          </button>

          {/* Manage Selectable Type & Brand Options */}
          <button
            type="button"
            onClick={() => setIsCatalogModalOpen(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white hover:bg-indigo-50/70 text-indigo-700 border border-indigo-200/80 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-500" />
            <span>จัดการประเภท / ยี่ห้อ</span>
          </button>

          {/* Open A4 Portrait Paginated Report */}
          <button
            type="button"
            onClick={() =>
              onOpenA4Report(
                baseFilteredItems,
                showAssetNumber,
                showPhotosInReport &&
                  (photoReportConfig.showBeforePhoto || photoReportConfig.showAfterPhoto),
                {
                  initialLocationFilter: selectedLocation,
                  initialGroupByLocation: groupByLocation,
                }
              )
            }
            className="px-3.5 py-2 rounded-xl text-xs font-medium bg-teal-50 hover:bg-teal-100/80 text-teal-800 border border-teal-200/90 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            title={
              selectedLocation !== 'ALL'
                ? `เปิดรายงาน A4 แนวตั้งสำหรับพื้นที่: ${getLocationLabel(selectedLocation)}`
                : groupByLocation
                ? 'เปิดรายงาน A4 แนวตั้งแบบแยกตามพื้นที่ติดตั้ง'
                : 'เปิดรายงาน A4 แนวตั้ง'
            }
          >
            <Printer className="w-3.5 h-3.5 text-teal-600" />
            <span>
              {selectedLocation !== 'ALL'
                ? 'รายงาน A4 (พื้นที่นี้)'
                : groupByLocation
                ? 'รายงาน A4 (ตามพื้นที่)'
                : 'รายงาน A4 แนวตั้ง'}
            </span>
          </button>

          {/* Batch Add CTA: Multiple Identical Products with Different S/N */}
          <button
            type="button"
            onClick={() => handleOpenAdd('batch')}
            className="px-3.5 py-2 rounded-xl text-xs font-medium bg-indigo-50 hover:bg-indigo-100/80 text-indigo-700 border border-indigo-200/90 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            title="เพิ่มอุปกรณ์สินค้าเดียวกันหลายจำนวนพร้อมกัน โดยกรอกเฉพาะซีเรียลนัมเบอร์ที่ต่างกัน"
          >
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>เพิ่มหลายรายการ (S/N)</span>
          </button>

          {/* Primary CTA: Add Equipment */}
          <button
            type="button"
            onClick={() => handleOpenAdd('single')}
            className="px-4 py-2 rounded-xl text-xs font-medium bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-sm shadow-blue-600/20 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>เพิ่มอุปกรณ์สินค้า</span>
          </button>
        </div>
      </div>

      {/* Filter & Utility Toolbar */}
      <div className="bg-white border border-blue-100/90 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-blue-500/70" />
              <input
                type="text"
                placeholder="ค้นหาประเภท, ยี่ห้อ, รุ่น, พื้นที่ติดตั้ง, จุดติดตั้ง, ซีเรียล, เลขครุภัณฑ์..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2 text-xs bg-blue-50/35 border border-blue-100 rounded-xl focus:outline-hidden focus:border-blue-500 focus:bg-white transition-colors"
              />
            </div>

            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className={`px-3.5 py-2 text-xs border rounded-xl font-medium focus:outline-hidden focus:border-teal-500 cursor-pointer max-w-[230px] transition-colors ${
                selectedLocation !== 'ALL'
                  ? 'bg-teal-50 text-teal-800 border-teal-300'
                  : 'bg-blue-50/35 text-slate-700 border-blue-100'
              }`}
              title="กรองรายการอุปกรณ์ตามพื้นที่ติดตั้ง"
            >
              <option value="ALL">พื้นที่ติดตั้งทั้งหมด ({baseFilteredItems.length})</option>
              {locationOptions.map((loc) => (
                <option key={loc.key} value={loc.key}>
                  {loc.label} ({loc.count})
                </option>
              ))}
            </select>

            <select
              value={selectedDeviceType}
              onChange={(e) => setSelectedDeviceType(e.target.value)}
              className="px-3.5 py-2 text-xs bg-blue-50/35 border border-blue-100 rounded-xl text-slate-700 font-medium focus:outline-hidden focus:border-blue-500 cursor-pointer max-w-[200px]"
            >
              <option value="ALL">ประเภทอุปกรณ์ทั้งหมด</option>
              {filterTypeOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="px-3.5 py-2 text-xs bg-blue-50/35 border border-blue-100 rounded-xl text-slate-700 font-medium focus:outline-hidden focus:border-blue-500 cursor-pointer max-w-[165px]"
            >
              <option value="ALL">ยี่ห้อทั้งหมด</option>
              {filterBrandOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Display Mode Toggle: Flat List vs Group by Installation Area */}
            <div className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200/80 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setGroupByLocation(false)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  !groupByLocation
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ตารางรวม
              </button>
              <button
                type="button"
                onClick={() => setGroupByLocation(true)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                  groupByLocation
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="จัดกลุ่มแสดงรายการอุปกรณ์แยกตามพื้นที่ติดตั้ง"
              >
                <MapPin className="w-3 h-3" />
                <span>จัดกลุ่มตามพื้นที่</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsSerialPoolOpen(true)}
              className="px-3.5 py-2 text-xs font-medium bg-indigo-50 hover:bg-indigo-100/80 text-indigo-700 rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Barcode className="w-3.5 h-3.5 text-indigo-500" />
              <span>คลัง S/N ({availableSerialsInPool.length})</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 text-xs font-medium bg-white hover:bg-emerald-50/70 text-emerald-700 border border-emerald-200/80 rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Interactive Installation Area Quick-Filter Bar */}
        {locationOptions.length > 0 && (
          <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1 mr-1 whitespace-nowrap">
                <MapPin className="w-3.5 h-3.5 text-teal-600" />
                <span>พื้นที่ติดตั้ง:</span>
              </span>
              <button
                type="button"
                onClick={() => setSelectedLocation('ALL')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  selectedLocation === 'ALL'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                ทุกพื้นที่ ({baseFilteredItems.length})
              </button>
              {locationOptions.map((loc) => {
                const isActive = selectedLocation === loc.key;
                return (
                  <button
                    key={loc.key}
                    type="button"
                    onClick={() => setSelectedLocation(isActive ? 'ALL' : loc.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                      isActive
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-teal-50/60 hover:border-teal-300 hover:text-teal-800'
                    }`}
                  >
                    {loc.label} ({loc.count})
                  </button>
                );
              })}
            </div>

            {selectedLocation !== 'ALL' && (
              <button
                type="button"
                onClick={() =>
                  onOpenA4Report(
                    baseFilteredItems,
                    showAssetNumber,
                    showPhotosInReport &&
                      (photoReportConfig.showBeforePhoto || photoReportConfig.showAfterPhoto),
                    {
                      initialLocationFilter: selectedLocation,
                      initialGroupByLocation: false,
                    }
                  )
                }
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-3 h-3 text-teal-600" />
                <span>พิมพ์รายงาน A4 พื้นที่ &quot;{getLocationLabel(selectedLocation)}&quot;</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Equipment Inventory Table */}
      <div className="bg-white border border-blue-100/90 rounded-2xl overflow-hidden shadow-[0_2px_10px_-6px_rgba(37,99,235,0.08)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-teal-50/50 text-slate-700 font-semibold text-[11px] border-b border-blue-100">
                <th className="py-3.5 px-2.5 text-center w-24 text-blue-700/90 whitespace-nowrap">
                  ลำดับ / ย้าย
                </th>
                <th className="py-3.5 px-3.5 min-w-[165px]">ประเภทอุปกรณ์</th>
                <th className="py-3.5 px-3.5 min-w-[105px]">ยี่ห้อ</th>
                <th className="py-3.5 px-3.5 min-w-[125px]">รุ่นอุปกรณ์</th>
                <th className="py-3.5 px-3.5 min-w-[200px]">รายละเอียดอุปกรณ์</th>
                <th className="py-3.5 px-3.5 min-w-[140px]">ซีเรียลนัมเบอร์</th>
                <th className="py-3.5 px-3.5 min-w-[165px] bg-teal-50/75 text-teal-800">
                  พื้นที่ติดตั้ง
                </th>
                <th className="py-3.5 px-3.5 min-w-[155px]">ตำแหน่งจุดติดตั้ง</th>
                {showBeforePhotoInTable && (
                  <th className="py-3.5 px-3 text-center min-w-[164px] bg-blue-50/75 text-blue-700">
                    <div className="flex items-center justify-center gap-2">
                      <span>รูปก่อนติดตั้ง</span>
                      <button
                        type="button"
                        onClick={() => setShowBeforePhotoInTable(false)}
                        className="text-[10px] font-medium text-blue-500 hover:text-blue-900 underline cursor-pointer whitespace-nowrap"
                        title="ซ่อนคอลัมน์รูปก่อนติดตั้ง"
                      >
                        ซ่อน
                      </button>
                    </div>
                  </th>
                )}
                <th className="py-3.5 px-3 text-center min-w-[164px] text-emerald-700">
                  <div className="flex flex-col items-center gap-0.5">
                    <span>รูปหลังติดตั้ง</span>
                    {!showBeforePhotoInTable && (
                      <button
                        type="button"
                        onClick={() => setShowBeforePhotoInTable(true)}
                        className="text-[10px] font-medium text-blue-600 hover:text-blue-800 underline cursor-pointer whitespace-nowrap"
                        title="แสดงคอลัมน์รูปก่อนติดตั้ง"
                      >
                        + แสดงรูปก่อนติดตั้ง
                      </button>
                    )}
                  </div>
                </th>
                {showAssetNumber && (
                  <th className="py-3.5 px-3.5 min-w-[138px] bg-violet-50/90 text-violet-800">
                    <div className="flex items-center justify-between gap-1.5">
                      <span>หมายเลขครุภัณฑ์</span>
                      <button
                        type="button"
                        onClick={() => setShowAssetNumber(false)}
                        className="text-[10px] text-violet-500 hover:text-violet-900 underline cursor-pointer"
                        title="ซ่อนคอลัมน์หมายเลขครุภัณฑ์"
                      >
                        ซ่อน
                      </button>
                    </div>
                  </th>
                )}
                <th className="py-3.5 px-3 text-center w-40 sticky right-0 bg-slate-50 border-l border-blue-100/80 shadow-[-4px_0_8px_-4px_rgba(15,23,42,0.06)]">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50/80 text-slate-800">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={totalColsCount} className="py-14 text-center text-slate-400">
                    <ImageIcon className="w-8 h-8 mx-auto mb-2.5 text-blue-300" />
                    <div className="text-sm font-medium text-slate-600">
                      ไม่พบข้อมูลอุปกรณ์สินค้าในโครงการนี้
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      คลิกปุ่ม "เพิ่มอุปกรณ์สินค้า" เพื่อบันทึกรายการแรกของโครงการ
                    </p>
                  </td>
                </tr>
              ) : (
                (() => {
                  const renderEquipmentRow = (item: Equipment, visibleIndex: number) => {
                  const realIndex = projectIndexMap.get(item.id) ?? visibleIndex;
                  const canMoveUp = isFiltered ? visibleIndex > 0 : realIndex > 0;
                  const canMoveDown = isFiltered
                    ? visibleIndex < displayedOrderItems.length - 1
                    : realIndex < equipmentList.length - 1;
                  const isDraggingThis = draggedId === item.id;
                  const isDropTargetAbove =
                    dragOverId === item.id && dragOverPosition === 'above';
                  const isDropTargetBelow =
                    dragOverId === item.id && dragOverPosition === 'below';
                  const isFlashing = recentlyMovedId === item.id;
                  const isRowDraggable =
                    inlineEditingDetailsId !== item.id &&
                    inlineEditingAreaId !== item.id &&
                    movingRowId !== item.id;

                  return (
                  <tr
                    key={item.id}
                    draggable={isRowDraggable}
                    onDragStart={(e) => handleRowDragStart(e, item)}
                    onDragOver={(e) => handleRowDragOver(e, item)}
                    onDrop={(e) => handleRowDrop(e, item)}
                    onDragEnd={handleRowDragEnd}
                    className={`transition-colors align-top ${
                      isDraggingThis
                        ? 'opacity-45 bg-blue-50/60'
                        : isFlashing
                        ? 'bg-blue-100/60'
                        : 'hover:bg-blue-50/35'
                    } ${
                      isDropTargetAbove
                        ? 'border-t-2 border-t-blue-600 bg-blue-50/40'
                        : ''
                    } ${
                      isDropTargetBelow
                        ? 'border-b-2 border-b-blue-600 bg-blue-50/40'
                        : ''
                    }`}
                  >
                    {/* # & Reorder Controls */}
                    <td className="py-3.5 px-2 text-center select-none">
                      <div className="flex flex-col items-center gap-1.5">
                        <div className="flex items-center justify-center gap-1">
                          <span
                            className="text-slate-300 hover:text-blue-600 cursor-grab active:cursor-grabbing p-0.5 rounded"
                            title="ลากแถวนี้ขึ้นหรือลงเพื่อย้ายลำดับ"
                          >
                            <GripVertical className="w-3.5 h-3.5" />
                          </span>

                          {movingRowId === item.id ? (
                            <input
                              type="number"
                              min={1}
                              max={equipmentList.length}
                              autoFocus
                              value={moveRowDraft}
                              onChange={(e) => setMoveRowDraft(e.target.value)}
                              onBlur={() => handleCommitJumpPosition(item)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleCommitJumpPosition(item);
                                } else if (e.key === 'Escape') {
                                  e.preventDefault();
                                  setMovingRowId(null);
                                  setMoveRowDraft('');
                                }
                              }}
                              className="w-11 px-1 py-0.5 text-center font-mono text-xs font-semibold text-blue-700 bg-white border border-blue-500 rounded-md focus:outline-hidden tabular-nums"
                              title={`พิมพ์เลขลำดับ 1-${equipmentList.length} แล้วกด Enter`}
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStartJumpPosition(item)}
                              className="min-w-7 px-1.5 py-0.5 font-mono font-semibold text-xs text-blue-700 bg-blue-50/70 hover:bg-blue-100 border border-blue-100 hover:border-blue-300 rounded-md tabular-nums transition-colors cursor-pointer"
                              title="คลิกเพื่อพิมพ์เลขลำดับที่ต้องการย้ายไป"
                            >
                              {realIndex + 1}
                            </button>
                          )}
                        </div>

                        <div className="inline-flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={!canMoveUp}
                            onClick={() => handleMoveRowByStep(item, 'up', visibleIndex)}
                            className="p-0.5 rounded border border-slate-200 bg-white text-slate-500 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                            title="ย้ายขึ้น 1 ลำดับ"
                          >
                            <ChevronUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={!canMoveDown}
                            onClick={() => handleMoveRowByStep(item, 'down', visibleIndex)}
                            className="p-0.5 rounded border border-slate-200 bg-white text-slate-500 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                            title="ย้ายลง 1 ลำดับ"
                          >
                            <ChevronDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* 1. ประเภทอุปกรณ์ */}
                    <td className="py-4 px-3.5">
                      <div className="font-medium text-slate-900 leading-snug">
                        {item.deviceType}
                      </div>
                      <div className="text-[11px] text-indigo-500/80 mt-0.5">{item.systemType}</div>
                    </td>

                    {/* 2. ยี่ห้ออุปกรณ์ */}
                    <td className="py-4 px-3.5 font-semibold text-blue-700">
                      {item.brand || '-'}
                    </td>

                    {/* 3. รุ่นอุปกรณ์ */}
                    <td className="py-4 px-3.5 font-mono text-slate-700">
                      {item.model || '-'}
                    </td>

                    {/* 4. รายละเอียดอุปกรณ์ (คลิกแก้ไขได้โดยตรงในตาราง) */}
                    <td className="py-3.5 px-3.5 min-w-[220px] max-w-[280px]">
                      {inlineEditingDetailsId === item.id ? (
                        <div className="space-y-1.5">
                          <textarea
                            rows={3}
                            autoFocus
                            value={inlineDetailsDraft}
                            onChange={(e) => setInlineDetailsDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                e.preventDefault();
                                handleCancelInlineDetails();
                              } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveInlineDetails(item);
                              }
                            }}
                            placeholder="พิมพ์รายละเอียดอุปกรณ์..."
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-blue-400 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 text-slate-800 leading-relaxed"
                          />
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={handleCancelInlineDetails}
                              className="px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md cursor-pointer"
                            >
                              ยกเลิก
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveInlineDetails(item)}
                              className="px-2.5 py-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>บันทึก</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => handleStartInlineDetailsEdit(item)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleStartInlineDetailsEdit(item);
                            }
                          }}
                          title="คลิกเพื่อแก้ไขรายละเอียดอุปกรณ์"
                          className="group/details cursor-pointer rounded-lg p-1.5 -m-1.5 hover:bg-blue-50/70 border border-transparent hover:border-blue-200/80 transition-colors"
                        >
                          <div className="text-slate-600 leading-relaxed whitespace-pre-wrap break-words">
                            {getDisplayDetails(item) || (
                              <span className="text-slate-400 italic">คลิกเพื่อเพิ่มรายละเอียด...</span>
                            )}
                          </div>
                          <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-blue-600 opacity-75 group-hover/details:opacity-100 transition-opacity">
                            <Edit2 className="w-2.5 h-2.5" />
                            <span>แก้ไขรายละเอียด</span>
                          </div>
                        </div>
                      )}
                    </td>

                    {/* 5. หมายเลขซีเรียลนัมเบอร์ */}
                    <td className="py-4 px-3.5 font-mono text-slate-800">
                      <span className="bg-blue-50/55 border border-blue-100 rounded-lg px-2 py-1 inline-block text-[11px] text-slate-800 break-all">
                        {item.serialNumber || '-'}
                      </span>
                    </td>

                    {/* พื้นที่ติดตั้ง (คลิกแก้ไขได้โดยตรงในตาราง) */}
                    <td className="py-3.5 px-3.5 min-w-[165px] max-w-[210px] bg-teal-50/20">
                      {inlineEditingAreaId === item.id ? (
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            autoFocus
                            value={inlineAreaDraft}
                            onChange={(e) => setInlineAreaDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                e.preventDefault();
                                handleCancelInlineArea();
                              } else if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveInlineArea(item);
                              }
                            }}
                            placeholder="ระบุพื้นที่ติดตั้ง เช่น อาคาร A - ชั้น 1"
                            className="w-full px-2 py-1 text-xs bg-white border border-teal-500 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 text-slate-800"
                          />
                          {existingInstallationAreas.length > 0 && (
                            <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                              {existingInstallationAreas.slice(0, 6).map((areaName) => (
                                <button
                                  key={areaName}
                                  type="button"
                                  onClick={() => handleSaveInlineArea(item, areaName)}
                                  className="px-1.5 py-0.5 text-[10px] font-medium bg-white hover:bg-teal-50 text-teal-800 border border-teal-200 rounded cursor-pointer truncate max-w-[160px]"
                                  title={`เลือกพื้นที่: ${areaName}`}
                                >
                                  {areaName}
                                </button>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={handleCancelInlineArea}
                              className="px-2 py-0.5 text-[10px] font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded cursor-pointer"
                            >
                              ยกเลิก
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveInlineArea(item)}
                              className="px-2 py-0.5 text-[10px] font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded inline-flex items-center gap-0.5 cursor-pointer"
                            >
                              <Check className="w-2.5 h-2.5" />
                              <span>บันทึก</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => handleStartInlineAreaEdit(item)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleStartInlineAreaEdit(item);
                            }
                          }}
                          title="คลิกเพื่อระบุหรือแก้ไขพื้นที่ติดตั้ง"
                          className="group/area cursor-pointer rounded-lg p-1.5 -m-1.5 hover:bg-teal-50/80 border border-transparent hover:border-teal-200 transition-colors"
                        >
                          {item.installationArea?.trim() ? (
                            <div className="flex items-start gap-1.5 text-teal-950 font-medium leading-snug">
                              <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                              <span className="break-words">{item.installationArea.trim()}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">
                              + ระบุพื้นที่ติดตั้ง
                            </span>
                          )}
                          <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-teal-700 opacity-0 group-hover/area:opacity-100 transition-opacity">
                            <Edit2 className="w-2.5 h-2.5" />
                            <span>แก้ไขพื้นที่</span>
                          </div>
                        </div>
                      )}
                    </td>

                    {/* ตำแหน่งจุดติดตั้ง */}
                    <td className="py-4 px-3.5 max-w-[180px]">
                      {item.location ? (
                        <span className="text-slate-700 leading-snug break-words">
                          {item.location}
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>

                    {/* 6. รูปอุปกรณ์ก่อนการติดตั้ง (แสดง/ซ่อนได้) */}
                    {showBeforePhotoInTable && (
                      <td className="py-3.5 px-3 text-center">
                        {item.beforeImage ? (
                          <div className="inline-flex flex-col items-center gap-1.5">
                            <img
                              src={item.beforeImage}
                              alt="รูปอุปกรณ์ก่อนการติดตั้ง"
                              onClick={() => setViewingPhotoItem(item)}
                              className="w-36 h-24 rounded-xl object-cover border border-blue-200 hover:border-blue-600 shadow-2xs cursor-pointer transition-all hover:scale-[1.02]"
                              title="คลิกเพื่อดูภาพขนาดใหญ่"
                            />
                            <label className="text-[11px] font-medium text-blue-600 hover:text-blue-800 hover:underline cursor-pointer">
                              เปลี่ยนรูป
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleQuickRowImageUpload(e, item, 'beforeImage')}
                                className="hidden"
                              />
                            </label>
                          </div>
                        ) : (
                          <label className="inline-flex flex-col items-center justify-center w-36 h-24 border border-dashed border-blue-200 hover:border-blue-500 bg-blue-50/40 hover:bg-blue-50 rounded-xl text-[11px] font-medium text-blue-600 hover:text-blue-700 transition-colors cursor-pointer">
                            <Camera className="w-4 h-4 mb-1 text-blue-500" />
                            <span>+ อัปโหลดก่อนติดตั้ง</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleQuickRowImageUpload(e, item, 'beforeImage')}
                              className="hidden"
                            />
                          </label>
                        )}
                      </td>
                    )}

                    {/* 7. รูปอุปกรณ์หลังการติดตั้ง (ขนาดใหญ่ชัดเจน) */}
                    <td className="py-3.5 px-3 text-center">
                      {item.afterImage ? (
                        <div className="inline-flex flex-col items-center gap-1.5">
                          <img
                            src={item.afterImage}
                            alt="รูปอุปกรณ์หลังการติดตั้ง"
                            onClick={() => setViewingPhotoItem(item)}
                            className="w-36 h-24 rounded-xl object-cover border border-emerald-200 hover:border-emerald-600 shadow-2xs cursor-pointer transition-all hover:scale-[1.02]"
                            title="คลิกเพื่อดูภาพขนาดใหญ่"
                          />
                          <label className="text-[11px] font-medium text-emerald-700 hover:underline cursor-pointer">
                            เปลี่ยนรูป
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleQuickRowImageUpload(e, item, 'afterImage')}
                              className="hidden"
                            />
                          </label>
                        </div>
                      ) : (
                        <label className="inline-flex flex-col items-center justify-center w-36 h-24 border border-dashed border-emerald-200 hover:border-emerald-500 bg-emerald-50/40 hover:bg-emerald-50 rounded-xl text-[11px] font-medium text-emerald-700 transition-colors cursor-pointer">
                          <Camera className="w-4 h-4 mb-1 text-emerald-500" />
                          <span>+ อัปโหลดหลังติดตั้ง</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleQuickRowImageUpload(e, item, 'afterImage')}
                            className="hidden"
                          />
                        </label>
                      )}
                    </td>

                    {/* 8. หมายเลขครุภัณฑ์ (แสดง/ซ่อนได้) */}
                    {showAssetNumber && (
                      <td className="py-4 px-3.5 font-mono bg-violet-50/30">
                        {item.assetNumber ? (
                          <span className="text-violet-800 font-semibold text-[11px] break-all">
                            {item.assetNumber}
                          </span>
                        ) : (
                          <span className="text-slate-300 text-[11px]">-</span>
                        )}
                      </td>
                    )}

                    {/* จัดการ (Sticky Right) */}
                    <td className="py-4 px-2.5 text-center sticky right-0 bg-white border-l border-blue-50 shadow-[-4px_0_8px_-4px_rgba(15,23,42,0.05)]">
                      {pendingDeleteId === item.id ? (
                        <div className="flex flex-col items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(item)}
                            className="px-2.5 py-1 text-[10px] font-medium bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer"
                          >
                            ยืนยันลบ
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="text-[10px] text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            ยกเลิก
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1.5">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenInsertAt(item)}
                              className="px-2 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50/90 hover:bg-emerald-100 border border-emerald-200/80 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              title={`แทรกอุปกรณ์ใหม่ต่อจากลำดับที่ ${realIndex + 1}`}
                            >
                              <ListPlus className="w-3 h-3" />
                              <span>แทรก</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(item)}
                              className="px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50/80 hover:bg-blue-100 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              title="แก้ไขข้อมูลอุปกรณ์ทั้งหมด"
                            >
                              <Edit2 className="w-3 h-3" />
                              <span>แก้ไข</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(item.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                              title="ลบรายการ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                  );
                  };

                  if (!groupByLocation) {
                    return filteredItems.map((item, idx) => renderEquipmentRow(item, idx));
                  }

                  let runningVisibleIdx = 0;
                  return groupedByLocation.map((group) => (
                    <React.Fragment key={`loc-group-${group.key}`}>
                      <tr className="bg-teal-50/70 border-y border-teal-200/80">
                        <td colSpan={totalColsCount} className="py-2.5 px-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs">
                              <MapPin className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                              <span className="font-semibold text-slate-900">
                                พื้นที่ติดตั้ง: {group.label}
                              </span>
                              <span className="text-slate-400" aria-hidden="true">·</span>
                              <span className="font-mono text-[11px] font-medium text-teal-800 tabular-nums">
                                {group.items.length} รายการ
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {selectedLocation === 'ALL' && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedLocation(group.key)}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  แสดงเฉพาะพื้นที่นี้
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenA4Report(
                                    baseFilteredItems,
                                    showAssetNumber,
                                    showPhotosInReport &&
                                      (photoReportConfig.showBeforePhoto ||
                                        photoReportConfig.showAfterPhoto),
                                    {
                                      initialLocationFilter: group.key,
                                      initialGroupByLocation: false,
                                    }
                                  )
                                }
                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-teal-800 bg-white hover:bg-teal-100/70 border border-teal-300 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <Printer className="w-3 h-3 text-teal-600" />
                                <span>รายงาน A4 พื้นที่นี้</span>
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                      {group.items.map((item) => {
                        const row = renderEquipmentRow(item, runningVisibleIdx);
                        runningVisibleIdx += 1;
                        return row;
                      })}
                    </React.Fragment>
                  ));
                })()
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage Editable Options Modal (1. ประเภทอุปกรณ์ & 2. ยี่ห้ออุปกรณ์) */}
      <Modal
        isOpen={isCatalogModalOpen}
        onClose={() => setIsCatalogModalOpen(false)}
        title="จัดการตัวเลือกประเภทอุปกรณ์และยี่ห้ออุปกรณ์"
        subtitle="เพิ่มหรือลบรายการตัวเลือกสำหรับช่องเลือกประเภทอุปกรณ์และยี่ห้ออุปกรณ์"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          {/* Column 1: ประเภทอุปกรณ์ */}
          <div className="space-y-3">
            <div className="font-semibold text-slate-900">
              1. ตัวเลือกประเภทอุปกรณ์ ({catalog.deviceTypes.length})
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="พิมพ์ประเภทอุปกรณ์ใหม่..."
                value={newTypeInput}
                onChange={(e) => setNewTypeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTypeOption(newTypeInput);
                    setNewTypeInput('');
                  }
                }}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => {
                  handleAddTypeOption(newTypeInput);
                  setNewTypeInput('');
                }}
                className="px-3 py-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่ม</span>
              </button>
            </div>

            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-64 overflow-y-auto bg-slate-50/50">
              {catalog.deviceTypes.length === 0 ? (
                <div className="p-4 text-center text-slate-400">ยังไม่มีตัวเลือกประเภทอุปกรณ์</div>
              ) : (
                catalog.deviceTypes.map((typeName) => (
                  <div
                    key={typeName}
                    className="px-3 py-2 flex items-center justify-between gap-2 bg-white hover:bg-slate-50"
                  >
                    <span className="text-slate-800 break-words">{typeName}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTypeOption(typeName)}
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer shrink-0"
                      title={`ลบตัวเลือก "${typeName}"`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Column 2: ยี่ห้ออุปกรณ์ */}
          <div className="space-y-3">
            <div className="font-semibold text-slate-900">
              2. ตัวเลือกยี่ห้ออุปกรณ์ ({catalog.brands.length})
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="พิมพ์ชื่อยี่ห้ออุปกรณ์ใหม่..."
                value={newBrandInput}
                onChange={(e) => setNewBrandInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddBrandOption(newBrandInput);
                    setNewBrandInput('');
                  }
                }}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => {
                  handleAddBrandOption(newBrandInput);
                  setNewBrandInput('');
                }}
                className="px-3 py-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่ม</span>
              </button>
            </div>

            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-64 overflow-y-auto bg-slate-50/50">
              {catalog.brands.length === 0 ? (
                <div className="p-4 text-center text-slate-400">ยังไม่มีตัวเลือกยี่ห้ออุปกรณ์</div>
              ) : (
                catalog.brands.map((brandName) => (
                  <div
                    key={brandName}
                    className="px-3 py-2 flex items-center justify-between gap-2 bg-white hover:bg-slate-50"
                  >
                    <span className="text-slate-800 font-medium break-words">{brandName}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBrandOption(brandName)}
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer shrink-0"
                      title={`ลบตัวเลือก "${brandName}"`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 mt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setIsCatalogModalOpen(false)}
            className="px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg cursor-pointer"
          >
            เสร็จสิ้น
          </button>
        </div>
      </Modal>

      {/* Photo Comparison Lightbox Modal */}
      {viewingPhotoItem && (
        <Modal
          isOpen={!!viewingPhotoItem}
          onClose={() => setViewingPhotoItem(null)}
          title={`ภาพอุปกรณ์สินค้า: ${viewingPhotoItem.deviceType}`}
          subtitle={`ยี่ห้อ: ${viewingPhotoItem.brand} · รุ่น: ${viewingPhotoItem.model || '-'} · S/N: ${viewingPhotoItem.serialNumber || '-'}${
            viewingPhotoItem.installationArea ? ` · พื้นที่ติดตั้ง: ${viewingPhotoItem.installationArea}` : ''
          }${
            viewingPhotoItem.assetNumber ? ` · เลขครุภัณฑ์: ${viewingPhotoItem.assetNumber}` : ''
          }`}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <span className="text-[11px] text-slate-500">
                {showBeforePhotoInTable
                  ? 'แสดงเปรียบเทียบรูปก่อนติดตั้งและหลังติดตั้ง'
                  : 'แสดงเฉพาะรูปหลังติดตั้ง (ซ่อนรูปก่อนติดตั้งอยู่)'}
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={showBeforePhotoInTable}
                  onChange={(e) => setShowBeforePhotoInTable(e.target.checked)}
                  className="rounded accent-blue-600 cursor-pointer"
                />
                <span>แสดงรูปก่อนติดตั้ง</span>
              </label>
            </div>

            <div
              className={`grid grid-cols-1 gap-4 ${
                showBeforePhotoInTable ? 'md:grid-cols-2' : ''
              }`}
            >
              {/* 6. Before Installation */}
              {showBeforePhotoInTable && (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="text-xs font-semibold text-slate-800 mb-2 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-blue-700" />
                    <span>6. รูปอุปกรณ์ก่อนการติดตั้ง</span>
                  </div>
                  {viewingPhotoItem.beforeImage ? (
                    <div className="rounded-lg border border-slate-200 bg-white aspect-4/3 flex items-center justify-center overflow-hidden">
                      <img
                        src={viewingPhotoItem.beforeImage}
                        alt="รูปอุปกรณ์ก่อนการติดตั้ง"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="h-48 border border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center text-slate-400 bg-white">
                      <ImageIcon className="w-7 h-7 mb-1 opacity-30" />
                      <span className="text-xs">ไม่มีรูปอุปกรณ์ก่อนติดตั้ง</span>
                    </div>
                  )}
                </div>
              )}

              {/* 7. After Installation */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="text-xs font-semibold text-slate-800 mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>7. รูปอุปกรณ์หลังการติดตั้ง</span>
                </div>
                {viewingPhotoItem.afterImage ? (
                  <div className="rounded-lg border border-slate-200 bg-white aspect-4/3 flex items-center justify-center overflow-hidden">
                    <img
                      src={viewingPhotoItem.afterImage}
                      alt="รูปอุปกรณ์หลังการติดตั้ง"
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="h-48 border border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center text-slate-400 bg-white">
                    <ImageIcon className="w-7 h-7 mb-1 opacity-30" />
                    <span className="text-xs">ไม่มีรูปอุปกรณ์หลังติดตั้ง</span>
                  </div>
                )}
              </div>
            </div>

            {(viewingPhotoItem.details || viewingPhotoItem.notes) && (
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                <span className="font-semibold text-slate-700 mr-1.5">4. รายละเอียดอุปกรณ์:</span>
                <span className="text-slate-600">
                  {viewingPhotoItem.details || viewingPhotoItem.notes}
                </span>
              </div>
            )}

            <div className="flex justify-between items-center pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  const item = viewingPhotoItem;
                  setViewingPhotoItem(null);
                  handleOpenEdit(item);
                }}
                className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>แก้ไขข้อมูล / เปลี่ยนรูปภาพ</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingPhotoItem(null)}
                className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Add / Edit Equipment Modal (Exact 8 Fields) */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setInsertContext(null);
        }}
        title={
          editingItem
            ? 'แก้ไขข้อมูลอุปกรณ์สินค้า'
            : addMode === 'batch'
            ? insertContext
              ? `แทรกอุปกรณ์หลายรายการพร้อมกัน (เริ่มลำดับที่ ${targetPosition})`
              : 'เพิ่มอุปกรณ์สินค้าหลายรายการพร้อมกัน (สินค้าเดียวกัน ต่าง S/N)'
            : insertContext
            ? `แทรกอุปกรณ์สินค้าใหม่ (ลำดับที่ ${targetPosition})`
            : 'เพิ่มข้อมูลอุปกรณ์สินค้าในโครงการ'
        }
        subtitle={
          !editingItem && addMode === 'batch'
            ? 'กรอกข้อมูลสินค้าเพียงครั้งเดียว แล้ววาง/เลือกหมายเลขซีเรียลนัมเบอร์ทั้งหมดเพื่อสร้างหลายแถวพร้อมกัน'
            : 'เลือกประเภทอุปกรณ์และยี่ห้ออุปกรณ์ (เพิ่ม/ลบตัวเลือกได้) พร้อมรายละเอียด ซีเรียลนัมเบอร์ รูปก่อน–หลังติดตั้ง และเลขครุภัณฑ์'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-slate-800">
          {/* โหมดการเพิ่ม: 1 รายการ vs หลายรายการพร้อมกัน (เฉพาะตอนเพิ่มใหม่) */}
          {!editingItem && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => {
                  setAddMode('single');
                  setBatchFormError('');
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  addMode === 'single'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่ม 1 รายการ</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddMode('batch');
                  setBatchFormError('');
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  addMode === 'batch'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>เพิ่มหลายรายการพร้อมกัน (ต่าง S/N)</span>
              </button>
            </div>
          )}

          {/* ตำแหน่งลำดับในตาราง (แทรกหรือย้ายลำดับได้) */}
          <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-blue-900 inline-flex items-center gap-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-blue-700" />
                <span>
                  {editingItem
                    ? 'ตำแหน่งลำดับในตาราง (เปลี่ยนลำดับได้)'
                    : 'ตำแหน่งลำดับที่จะแทรก/เพิ่มในตาราง'}
                </span>
              </label>

              {insertContext && !editingItem && (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTargetPosition(insertContext.anchorRow)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      targetPosition === insertContext.anchorRow
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-blue-700 border-blue-200 hover:bg-blue-100/70'
                    }`}
                  >
                    แทรกก่อนลำดับที่ {insertContext.anchorRow}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetPosition(insertContext.anchorRow + 1)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      targetPosition === insertContext.anchorRow + 1
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-blue-700 border-blue-200 hover:bg-blue-100/70'
                    }`}
                  >
                    แทรกหลังลำดับที่ {insertContext.anchorRow}
                  </button>
                </div>
              )}
            </div>

            <select
              value={targetPosition}
              onChange={(e) => setTargetPosition(Number(e.target.value))}
              className="w-full px-3 py-1.5 text-xs font-medium bg-white border border-blue-200 rounded-lg text-slate-800 focus:border-blue-600 focus:outline-hidden cursor-pointer"
            >
              {editingItem
                ? equipmentList.map((eq, idx) => {
                    const pos = idx + 1;
                    const isSelf = eq.id === editingItem.id;
                    return (
                      <option key={eq.id} value={pos}>
                        ลำดับที่ {pos}
                        {isSelf
                          ? ' (ตำแหน่งปัจจุบัน)'
                          : ` — ย้ายไปแทนตำแหน่งของ ${eq.deviceType}${
                              eq.serialNumber ? ` (${eq.serialNumber})` : ''
                            }`}
                      </option>
                    );
                  })
                : Array.from({ length: equipmentList.length + 1 }, (_, idx) => {
                    const pos = idx + 1;
                    const existingAtSlot = equipmentList[idx];
                    return (
                      <option key={pos} value={pos}>
                        {existingAtSlot
                          ? `ลำดับที่ ${pos} — แทรกก่อน "${existingAtSlot.deviceType}"${
                              existingAtSlot.serialNumber
                                ? ` (S/N: ${existingAtSlot.serialNumber})`
                                : ''
                            }`
                          : `ลำดับที่ ${pos} (ท้ายตาราง)`}
                      </option>
                    );
                  })}
            </select>
          </div>

          {/* 1. ประเภทอุปกรณ์ (Selectable + Add/Delete inline) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800">
                1. ประเภทอุปกรณ์ <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setShowInlineTypeManager(!showInlineTypeManager)}
                className="text-[11px] font-semibold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer"
              >
                {showInlineTypeManager ? 'ซ่อนการจัดการตัวเลือก' : '+ เพิ่ม / ลบตัวเลือกประเภทอุปกรณ์'}
              </button>
            </div>

            <select
              required
              value={form.deviceType || ''}
              onChange={(e) => setForm({ ...form, deviceType: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-blue-600 focus:outline-hidden cursor-pointer"
            >
              <option value="" disabled>
                -- เลือกประเภทอุปกรณ์ --
              </option>
              {formTypeOptions.map((typeName) => (
                <option key={typeName} value={typeName}>
                  {typeName}
                </option>
              ))}
            </select>

            {showInlineTypeManager && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="พิมพ์ชื่อประเภทอุปกรณ์ใหม่เพื่อเพิ่มในตัวเลือก..."
                    value={inlineTypeInput}
                    onChange={(e) => setInlineTypeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTypeOption(inlineTypeInput, true);
                        setInlineTypeInput('');
                      }
                    }}
                    className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-hidden focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      handleAddTypeOption(inlineTypeInput, true);
                      setInlineTypeInput('');
                    }}
                    className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-md inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่มและเลือก</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pt-1">
                  {catalog.deviceTypes.map((typeName) => (
                    <span
                      key={typeName}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] border ${
                        form.deviceType === typeName
                          ? 'bg-blue-50 border-blue-300 text-blue-900 font-medium'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, deviceType: typeName })}
                        className="cursor-pointer hover:text-blue-700"
                      >
                        {typeName}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveTypeOption(typeName)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer ml-0.5"
                        title={`ลบ "${typeName}" ออกจากตัวเลือก`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2. ยี่ห้ออุปกรณ์ (Selectable + Add/Delete inline) & 3. รุ่นอุปกรณ์ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800">
                  2. ยี่ห้ออุปกรณ์ <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowInlineBrandManager(!showInlineBrandManager)}
                  className="text-[11px] font-semibold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer"
                >
                  {showInlineBrandManager ? 'ซ่อน' : '+ เพิ่ม / ลบยี่ห้อ'}
                </button>
              </div>

              <select
                required
                value={form.brand || ''}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-blue-600 focus:outline-hidden cursor-pointer"
              >
                <option value="" disabled>
                  -- เลือกยี่ห้ออุปกรณ์ --
                </option>
                {formBrandOptions.map((brandName) => (
                  <option key={brandName} value={brandName}>
                    {brandName}
                  </option>
                ))}
              </select>

              {showInlineBrandManager && (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="พิมพ์ชื่อยี่ห้อใหม่..."
                      value={inlineBrandInput}
                      onChange={(e) => setInlineBrandInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddBrandOption(inlineBrandInput, true);
                          setInlineBrandInput('');
                        }
                      }}
                      className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-hidden focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        handleAddBrandOption(inlineBrandInput, true);
                        setInlineBrandInput('');
                      }}
                      className="px-2.5 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-md inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>เพิ่ม</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {catalog.brands.map((brandName) => (
                      <span
                        key={brandName}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] border ${
                          form.brand === brandName
                            ? 'bg-blue-50 border-blue-300 text-blue-900 font-medium'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, brand: brandName })}
                          className="cursor-pointer hover:text-blue-700"
                        >
                          {brandName}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveBrandOption(brandName)}
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          title={`ลบ "${brandName}" ออกจากตัวเลือก`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-2">
                3. รุ่นอุปกรณ์ (Model)
              </label>
              <input
                type="text"
                placeholder="เช่น DS-2CD2186G2-IS, Catalyst C9300"
                value={form.model || ''}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-hidden font-mono"
              />
            </div>
          </div>

          {/* 4. รายละเอียดอุปกรณ์ */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              4. รายละเอียดอุปกรณ์ (Specifications & Details)
            </label>
            <textarea
              rows={3}
              placeholder="ระบุสเปก ความละเอียด จำนวนพอร์ต หรือรายละเอียดประกอบสินค้า..."
              value={form.details || ''}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-hidden"
            />
          </div>

          {/* พื้นที่ติดตั้ง & ตำแหน่งจุดติดตั้ง */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 bg-teal-50/45 border border-teal-200/80 rounded-xl">
            <div className="space-y-2">
              <label className="text-xs font-bold text-teal-950 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-teal-600" />
                <span>พื้นที่ติดตั้ง (Installation Area / โซน)</span>
              </label>
              <input
                type="text"
                placeholder="เช่น อาคาร A - ชั้น 1, ห้อง Server Room, ภายนอกอาคาร"
                value={form.installationArea || ''}
                onChange={(e) => setForm({ ...form, installationArea: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-teal-300 rounded-lg focus:border-teal-600 focus:outline-hidden"
              />
              {existingInstallationAreas.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[10px] font-medium text-slate-500">เลือกพื้นที่ที่มีในโครงการ:</span>
                  {existingInstallationAreas.map((areaName) => {
                    const isSelected = (form.installationArea || '').trim() === areaName;
                    return (
                      <button
                        key={areaName}
                        type="button"
                        onClick={() => setForm({ ...form, installationArea: areaName })}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-white text-teal-800 border-teal-200 hover:bg-teal-50'
                        }`}
                      >
                        {areaName}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <span>ตำแหน่งจุดติดตั้ง (Installation Point)</span>
              </label>
              <input
                type="text"
                placeholder="เช่น โถงลิฟต์ ชั้น 1, เสาทางเข้าด้านหน้า, ตู้ Rack 1"
                value={form.location || ''}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-hidden"
              />
              <p className="text-[10px] text-slate-500">
                ระบุจุดยึดติดเฉพาะตัวอุปกรณ์ภายในพื้นที่ติดตั้ง (แยกจากพื้นที่ติดตั้งเพื่อจัดกลุ่มรายงานได้แม่นยำ)
              </p>
            </div>
          </div>

          {/* 5. หมายเลขซีเรียลนัมเบอร์ & 8. หมายเลขครุภัณฑ์ */}
          {!editingItem && addMode === 'batch' ? (
            <div className="p-3.5 bg-indigo-50/50 border border-indigo-200/90 rounded-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-600" />
                    <span>
                      5. รายการหมายเลขซีเรียลนัมเบอร์ทั้งหมด (1 บรรทัด = 1 อุปกรณ์){' '}
                      <span className="text-rose-500">*</span>
                    </span>
                  </label>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    วางหลายบรรทัด สแกนบาร์โค้ดต่อเนื่อง หรือคั่นด้วยเครื่องหมายจุลภาค (,) · ระบบจะสร้างแถวให้ครบตามจำนวน S/N
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {availableSerialsInPool.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowPoolBatchPicker((prev) => !prev);
                        setShowSeqGenerator(false);
                      }}
                      className="px-2.5 py-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Barcode className="w-3.5 h-3.5" />
                      <span>เลือกจากคลัง S/N ({availableSerialsInPool.length})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setShowSeqGenerator((prev) => !prev);
                      setShowPoolBatchPicker(false);
                    }}
                    className="px-2.5 py-1 text-[11px] font-semibold text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200 rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>สร้าง S/N เรียงเลข</span>
                  </button>
                </div>
              </div>

              {/* Multi-Select Picker from Serial Pool */}
              {showPoolBatchPicker && availableSerialsInPool.length > 0 && (
                <div className="p-3 bg-white border border-emerald-200 rounded-lg space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-emerald-900">
                      เลือกซีเรียลจากคลังที่พร้อมใช้งาน ({selectedPoolSerials.length}/{availableSerialsInPool.length})
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedPoolSerials.length === availableSerialsInPool.length) {
                            setSelectedPoolSerials([]);
                          } else {
                            setSelectedPoolSerials(
                              availableSerialsInPool.map((s) => s.serialNumber)
                            );
                          }
                        }}
                        className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        {selectedPoolSerials.length === availableSerialsInPool.length
                          ? 'ยกเลิกเลือกทั้งหมด'
                          : 'เลือกทั้งหมด'}
                      </button>
                      <button
                        type="button"
                        disabled={selectedPoolSerials.length === 0}
                        onClick={handleAppendSelectedPoolSerials}
                        className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-md cursor-pointer whitespace-nowrap"
                      >
                        เพิ่มที่เลือก ({selectedPoolSerials.length})
                      </button>
                    </div>
                  </div>
                  <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {availableSerialsInPool.map((s) => {
                      const checked = selectedPoolSerials.includes(s.serialNumber);
                      return (
                        <label
                          key={s.id}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-[11px] cursor-pointer transition-colors ${
                            checked
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold'
                              : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100/70'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedPoolSerials((prev) =>
                                prev.includes(s.serialNumber)
                                  ? prev.filter((item) => item !== s.serialNumber)
                                  : [...prev, s.serialNumber]
                              )
                            }
                            className="rounded accent-emerald-600 cursor-pointer"
                          />
                          <span className="font-mono truncate">{s.serialNumber}</span>
                          {s.brand && (
                            <span className="text-[10px] text-slate-500 truncate ml-auto">
                              {s.brand} {s.model || ''}
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sequential S/N Auto-Generator */}
              {showSeqGenerator && (
                <div className="p-3 bg-white border border-indigo-200 rounded-lg space-y-2.5">
                  <div className="text-[11px] font-semibold text-indigo-900">
                    สร้างชุดหมายเลข S/N เรียงลำดับอัตโนมัติ
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                        คำนำหน้า (Prefix)
                      </label>
                      <input
                        type="text"
                        value={seqPrefix}
                        onChange={(e) => setSeqPrefix(e.target.value)}
                        placeholder="เช่น SN-CAM-"
                        className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:border-indigo-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                        เลขเริ่มต้น
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={seqStart}
                        onChange={(e) => setSeqStart(Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:border-indigo-500 focus:outline-hidden tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                        จำนวนหลักเลข
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={8}
                        value={seqPad}
                        onChange={(e) => setSeqPad(Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:border-indigo-500 focus:outline-hidden tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                        จำนวน (ตัว)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={seqQty}
                        onChange={(e) => setSeqQty(Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:border-indigo-500 focus:outline-hidden tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] font-mono text-slate-500">
                      ตัวอย่าง: {seqPrefix}
                      {String(Math.max(0, seqStart)).padStart(Math.max(1, seqPad), '0')} ..{' '}
                      {seqPrefix}
                      {String(
                        Math.max(0, seqStart) + Math.max(1, Math.min(200, seqQty || 1)) - 1
                      ).padStart(Math.max(1, seqPad), '0')}
                    </span>
                    <button
                      type="button"
                      onClick={handleGenerateSequenceSerials}
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold rounded-md cursor-pointer whitespace-nowrap"
                    >
                      สร้างใส่ช่องด้านล่าง
                    </button>
                  </div>
                </div>
              )}

              {/* Multiline Serial Number Textarea */}
              <div>
                <textarea
                  rows={5}
                  placeholder={`SN-HKV-882001\nSN-HKV-882002\nSN-HKV-882003\nSN-HKV-882004`}
                  value={batchSerialText}
                  onChange={(e) => {
                    setBatchSerialText(e.target.value);
                    if (batchFormError) setBatchFormError('');
                  }}
                  className="w-full px-3 py-2 text-xs font-mono font-semibold bg-white border border-indigo-200 rounded-lg focus:border-indigo-600 focus:outline-hidden leading-relaxed"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-indigo-800 tabular-nums">
                      ตรวจพบ {parsedBatchSerials.length} รายการ
                    </span>
                    {batchDuplicateCount > 0 && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-amber-700 font-medium inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          <span>ซ้ำในช่องนี้ {batchDuplicateCount} รายการ</span>
                        </span>
                        <button
                          type="button"
                          onClick={handleDeduplicateBatchSerials}
                          className="text-blue-700 hover:underline font-semibold cursor-pointer"
                        >
                          ตัดรายการซ้ำ
                        </button>
                      </>
                    )}
                    {batchExistingInTableCount > 0 && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-amber-700 font-medium tabular-nums">
                          มี S/N ซ้ำกับในตารางแล้ว {batchExistingInTableCount} รายการ
                        </span>
                      </>
                    )}
                  </div>

                  {batchSerialText.trim() && (
                    <button
                      type="button"
                      onClick={() => setBatchSerialText('')}
                      className="text-slate-500 hover:text-rose-600 underline cursor-pointer"
                    >
                      ล้างรายการ S/N
                    </button>
                  )}
                </div>

                {batchFormError && (
                  <div className="mt-2 px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-[11px] font-medium flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{batchFormError}</span>
                  </div>
                )}
              </div>

              {/* 8. หมายเลขครุภัณฑ์ (ตัวเลือกสำหรับโหมดเพิ่มหลายรายการ) */}
              <div className="pt-2.5 border-t border-indigo-200/70 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-800 inline-flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-indigo-600" />
                    <span>8. หมายเลขครุภัณฑ์ (สำหรับชุดนี้)</span>
                  </label>

                  <div className="flex items-center gap-1 text-[11px]">
                    {(
                      [
                        { id: 'none', label: 'ไม่ระบุ' },
                        { id: 'auto', label: 'รันเลขอัตโนมัติ' },
                        { id: 'list', label: 'กรอกทีละบรรทัด' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBatchAssetMode(opt.id)}
                        className={`px-2 py-0.5 rounded-md font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          batchAssetMode === opt.id
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {batchAssetMode === 'auto' && (
                  <div className="space-y-1">
                    <input
                      type="text"
                      placeholder="เลขครุภัณฑ์เริ่มต้น เช่น AST-CCTV-69001 (ระบบจะรัน 69001, 69002, ... ให้อัตโนมัติ)"
                      value={batchAssetStart}
                      onChange={(e) => setBatchAssetStart(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:border-indigo-600 focus:outline-hidden font-mono"
                    />
                    {batchAssetStart.trim() && parsedBatchSerials.length > 0 && (
                      <div className="text-[11px] font-mono text-indigo-700">
                        ตัวอย่างเลขครุภัณฑ์: {resolveBatchAssetNumber(0)}
                        {parsedBatchSerials.length > 1
                          ? ` ถึง ${resolveBatchAssetNumber(parsedBatchSerials.length - 1)}`
                          : ''}
                      </div>
                    )}
                  </div>
                )}

                {batchAssetMode === 'list' && (
                  <textarea
                    rows={3}
                    placeholder={`วางเลขครุภัณฑ์ทีละบรรทัดให้ตรงกับลำดับ S/N ด้านบน\nAST-CCTV-69001\nAST-CCTV-69002`}
                    value={batchAssetText}
                    onChange={(e) => setBatchAssetText(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:border-indigo-600 focus:outline-hidden"
                  />
                )}
              </div>

              {/* Quick Preview of First Items */}
              {parsedBatchSerials.length > 0 && (
                <div className="p-2.5 bg-white border border-indigo-100 rounded-lg text-[11px] space-y-1">
                  <div className="font-semibold text-slate-700 tabular-nums">
                    ตัวอย่างรายการที่จะเพิ่ม ({parsedBatchSerials.length} รายการ · เริ่มที่ลำดับที่ {targetPosition})
                  </div>
                  <div className="space-y-0.5 font-mono text-[10px] text-slate-600">
                    {parsedBatchSerials.slice(0, 3).map((sn, i) => {
                      const asset = resolveBatchAssetNumber(i);
                      return (
                        <div key={`${sn}-${i}`} className="flex items-center gap-2 truncate">
                          <span className="text-blue-600 font-semibold tabular-nums">
                            #{targetPosition + i}
                          </span>
                          <span className="text-slate-900 font-semibold">{sn}</span>
                          {asset && (
                            <span className="text-indigo-700">· ครุภัณฑ์: {asset}</span>
                          )}
                        </div>
                      );
                    })}
                    {parsedBatchSerials.length > 3 && (
                      <div className="text-slate-400">
                        ... และอีก {parsedBatchSerials.length - 3} รายการ
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-800">
                    5. หมายเลขซีเรียลนัมเบอร์ (S/N)
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsSerialPoolOpen(true)}
                    className="text-[11px] font-semibold text-blue-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Barcode className="w-3.5 h-3.5" />
                    <span>คลัง S/N ({availableSerialsInPool.length})</span>
                  </button>
                </div>
                <div className="space-y-1.5">
                  {availableSerialsInPool.length > 0 && (
                    <select
                      onChange={(e) => {
                        if (!e.target.value) return;
                        const found = availableSerialsInPool.find(
                          (s) => s.serialNumber === e.target.value
                        );
                        if (found) handleSelectSerialFromPool(found);
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-emerald-50 border border-emerald-300 rounded-lg text-emerald-900 font-semibold cursor-pointer"
                      defaultValue=""
                    >
                      <option value="" disabled>
                        เลือก S/N จากคลัง ({availableSerialsInPool.length} รายการ)...
                      </option>
                      {availableSerialsInPool.map((s) => (
                        <option key={s.id} value={s.serialNumber}>
                          {s.serialNumber} {s.brand ? `[${s.brand} ${s.model || ''}]` : ''}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    placeholder="ระบุหมายเลข Serial Number"
                    value={form.serialNumber || ''}
                    onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-hidden font-mono font-semibold"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-800 inline-flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-indigo-600" />
                    <span>8. หมายเลขครุภัณฑ์</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-indigo-700 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showAssetNumber}
                      onChange={(e) => setShowAssetNumber(e.target.checked)}
                      className="rounded text-indigo-600"
                    />
                    <span>แสดงในตาราง/รายงาน</span>
                  </label>
                </div>
                <input
                  type="text"
                  placeholder="เช่น AST-CCTV-69001 (เว้นว่างได้)"
                  value={form.assetNumber || ''}
                  onChange={(e) => setForm({ ...form, assetNumber: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-indigo-600 focus:outline-hidden font-mono"
                />
              </div>
            </div>
          )}

          {/* 6. รูปอุปกรณ์ก่อนการติดตั้ง & 7. รูปอุปกรณ์หลังการติดตั้ง */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-blue-700" />
                <span>
                  {showBeforePhotoInTable
                    ? '6. รูปอุปกรณ์ก่อนการติดตั้ง และ 7. รูปอุปกรณ์หลังการติดตั้ง'
                    : '7. รูปอุปกรณ์หลังการติดตั้ง'}
                </span>
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-blue-700 font-medium cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={showBeforePhotoInTable}
                  onChange={(e) => setShowBeforePhotoInTable(e.target.checked)}
                  className="rounded accent-blue-600 cursor-pointer"
                />
                <span>แสดงรูปก่อนติดตั้ง</span>
              </label>
            </div>

            {!showBeforePhotoInTable && form.beforeImage && (
              <div className="text-[11px] text-blue-700 bg-blue-50/70 border border-blue-200/80 rounded-lg px-2.5 py-1.5">
                รายการนี้มีรูปก่อนติดตั้งที่บันทึกไว้แล้ว (ติ๊ก &quot;แสดงรูปก่อนติดตั้ง&quot; หากต้องการดูหรือแก้ไข)
              </div>
            )}

            <div
              className={`grid grid-cols-1 gap-3 ${
                showBeforePhotoInTable ? 'sm:grid-cols-2' : ''
              }`}
            >
              {/* 6. Before */}
              {showBeforePhotoInTable && (
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <label className="block text-[11px] font-semibold text-slate-800 mb-1.5">
                    6. รูปอุปกรณ์ก่อนการติดตั้ง
                  </label>
                  {form.beforeImage ? (
                    <div className="relative rounded-lg overflow-hidden border border-slate-200 h-36 bg-slate-100 flex items-center justify-center">
                      <img
                        src={form.beforeImage}
                        alt="รูปก่อนติดตั้ง"
                        className="w-full h-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, beforeImage: '' })}
                        className="absolute top-1.5 right-1.5 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full cursor-pointer"
                        title="ลบรูปก่อนติดตั้ง"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center h-36 border border-dashed border-slate-300 hover:border-blue-600 rounded-lg cursor-pointer bg-slate-50 hover:bg-blue-50/40 transition-colors">
                      <Upload className="w-5 h-5 text-blue-700 mb-1" />
                      <span className="text-[11px] font-semibold text-slate-700">
                        อัปโหลดรูปก่อนติดตั้ง
                      </span>
                      <span className="text-[10px] text-slate-400">JPG / PNG ความคมชัดสูงสำหรับพิมพ์ A4</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, 'beforeImage')}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              )}

              {/* 7. After */}
              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <label className="block text-[11px] font-semibold text-slate-800 mb-1.5">
                  7. รูปอุปกรณ์หลังการติดตั้ง
                </label>
                {form.afterImage ? (
                  <div className="relative rounded-lg overflow-hidden border border-slate-200 h-36 bg-slate-100 flex items-center justify-center">
                    <img
                      src={form.afterImage}
                      alt="รูปหลังติดตั้ง"
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, afterImage: '' })}
                      className="absolute top-1.5 right-1.5 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full cursor-pointer"
                      title="ลบรูปหลังติดตั้ง"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-36 border border-dashed border-slate-300 hover:border-emerald-600 rounded-lg cursor-pointer bg-slate-50 hover:bg-emerald-50/40 transition-colors">
                    <Upload className="w-5 h-5 text-emerald-700 mb-1" />
                    <span className="text-[11px] font-semibold text-slate-700">
                      อัปโหลดรูปหลังติดตั้ง
                    </span>
                    <span className="text-[10px] text-slate-400">JPG / PNG ความคมชัดสูงสำหรับพิมพ์ A4</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'afterImage')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Secondary Metadata (System Category & Commissioning Status) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                หมวดหมู่ระบบ
              </label>
              <select
                value={form.systemType || 'CCTV'}
                onChange={(e) => setForm({ ...form, systemType: e.target.value as SystemType })}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:border-blue-600 focus:outline-hidden cursor-pointer"
              >
                <option value="CCTV">CCTV</option>
                <option value="Access Control">Access Control</option>
                <option value="Fire Alarm">Fire Alarm</option>
                <option value="Network">Network</option>
                <option value="Management">Management</option>
                <option value="Other">อื่นๆ</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                สถานะทดสอบ
              </label>
              <select
                value={form.status || 'Pending'}
                onChange={(e) => setForm({ ...form, status: e.target.value as CommissionStatus })}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:border-blue-600 focus:outline-hidden cursor-pointer"
              >
                <option value="Pending">Pending (รอดำเนินการ)</option>
                <option value="In Progress">In Progress (กำลังทดสอบ)</option>
                <option value="Passed">Passed (ผ่าน)</option>
                <option value="Failed">Failed (ไม่ผ่าน)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setInsertContext(null);
              }}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={!editingItem && addMode === 'batch' && parsedBatchSerials.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg cursor-pointer tabular-nums"
            >
              {editingItem
                ? 'บันทึกการแก้ไข'
                : addMode === 'batch'
                ? insertContext
                  ? `แทรกทั้งหมด ${parsedBatchSerials.length} รายการ (เริ่มลำดับที่ ${targetPosition})`
                  : `บันทึกทั้งหมด ${parsedBatchSerials.length} รายการ`
                : insertContext
                ? `แทรกไว้ที่ลำดับที่ ${targetPosition}`
                : 'บันทึกอุปกรณ์สินค้า'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Photo Report Display & Equipment Metadata Settings Modal */}
      <Modal
        isOpen={isPhotoReportModalOpen}
        onClose={() => setIsPhotoReportModalOpen(false)}
        title="ตั้งค่าการแสดงรูปภาพและข้อมูลอุปกรณ์ในรายงาน"
        subtitle="เลือกว่าจะแสดงรูปก่อนติดตั้ง / รูปหลังติดตั้ง และเลือกข้อมูลอุปกรณ์ที่ต้องการแสดงกำกับไปพร้อมกับภาพในรายงาน"
      >
        <div className="space-y-5 text-xs text-slate-800">
          {/* Step 1: Select Before / After Photos */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-slate-900">1. เลือกรูปภาพที่ต้องการแสดงในรายงาน</div>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    updatePhotoReportConfig({
                      ...photoReportConfig,
                      showBeforePhoto: true,
                      showAfterPhoto: true,
                    })
                  }
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    showPhotosInReport &&
                    photoReportConfig.showBeforePhoto &&
                    photoReportConfig.showAfterPhoto
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  ก่อน + หลัง
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePhotoReportConfig({
                      ...photoReportConfig,
                      showBeforePhoto: true,
                      showAfterPhoto: false,
                    })
                  }
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    showPhotosInReport &&
                    photoReportConfig.showBeforePhoto &&
                    !photoReportConfig.showAfterPhoto
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  เฉพาะก่อนติดตั้ง
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePhotoReportConfig({
                      ...photoReportConfig,
                      showBeforePhoto: false,
                      showAfterPhoto: true,
                    })
                  }
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    showPhotosInReport &&
                    !photoReportConfig.showBeforePhoto &&
                    photoReportConfig.showAfterPhoto
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  เฉพาะหลังติดตั้ง
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePhotoReportConfig({
                      ...photoReportConfig,
                      showBeforePhoto: false,
                      showAfterPhoto: false,
                    })
                  }
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    !showPhotosInReport ||
                    (!photoReportConfig.showBeforePhoto && !photoReportConfig.showAfterPhoto)
                      ? 'bg-slate-800 text-white border-slate-800'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  ไม่แสดงรูป
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label
                className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                  showPhotosInReport && photoReportConfig.showBeforePhoto
                    ? 'bg-blue-50/70 border-blue-300 text-blue-950'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100/70'
                }`}
              >
                <input
                  type="checkbox"
                  checked={showPhotosInReport && photoReportConfig.showBeforePhoto}
                  onChange={() => {
                    if (!showPhotosInReport) {
                      updatePhotoReportConfig({
                        ...photoReportConfig,
                        showBeforePhoto: true,
                      });
                    } else {
                      handleTogglePhotoTypeInConfig('showBeforePhoto');
                    }
                  }}
                  className="mt-0.5 rounded accent-blue-600 cursor-pointer"
                />
                <div>
                  <div className="font-semibold">รูปอุปกรณ์ก่อนการติดตั้ง (Pre-Installation)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    แสดงภาพอุปกรณ์ก่อนติดตั้งและสภาพหน้างานเริ่มต้น
                  </div>
                </div>
              </label>

              <label
                className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                  showPhotosInReport && photoReportConfig.showAfterPhoto
                    ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100/70'
                }`}
              >
                <input
                  type="checkbox"
                  checked={showPhotosInReport && photoReportConfig.showAfterPhoto}
                  onChange={() => {
                    if (!showPhotosInReport) {
                      updatePhotoReportConfig({
                        ...photoReportConfig,
                        showAfterPhoto: true,
                      });
                    } else {
                      handleTogglePhotoTypeInConfig('showAfterPhoto');
                    }
                  }}
                  className="mt-0.5 rounded accent-emerald-600 cursor-pointer"
                />
                <div>
                  <div className="font-semibold">รูปอุปกรณ์หลังการติดตั้ง (Post-Installation)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    แสดงภาพอุปกรณ์ที่ติดตั้งเรียบร้อยแล้วพร้อมส่งมอบงาน
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Step 2: Select Equipment Info Fields Shown With Each Photo */}
          <div className="space-y-2.5 pt-3 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-slate-900">
                2. เลือกข้อมูลอุปกรณ์ที่ต้องการแสดงไปกับภาพ ({countSelectedPhotoFields(photoReportConfig.fields)}/{EQUIPMENT_PHOTO_FIELD_OPTIONS.length})
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    const next: EquipmentPhotoReportConfig = {
                      ...photoReportConfig,
                      fields: { ...DEFAULT_EQUIPMENT_PHOTO_FIELDS },
                    };
                    setPhotoReportConfig(next);
                    saveEquipmentPhotoReportConfig(next);
                  }}
                  className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
                >
                  ค่าเริ่มต้น
                </button>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    const allOn = EQUIPMENT_PHOTO_FIELD_OPTIONS.reduce(
                      (acc, opt) => ({ ...acc, [opt.key]: true }),
                      { ...DEFAULT_EQUIPMENT_PHOTO_FIELDS }
                    );
                    const next: EquipmentPhotoReportConfig = {
                      ...photoReportConfig,
                      fields: allOn,
                    };
                    setPhotoReportConfig(next);
                    saveEquipmentPhotoReportConfig(next);
                  }}
                  className="text-blue-700 hover:underline font-semibold cursor-pointer"
                >
                  เลือกทั้งหมด
                </button>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    const allOff = EQUIPMENT_PHOTO_FIELD_OPTIONS.reduce(
                      (acc, opt) => ({ ...acc, [opt.key]: false }),
                      { ...DEFAULT_EQUIPMENT_PHOTO_FIELDS }
                    );
                    const next: EquipmentPhotoReportConfig = {
                      ...photoReportConfig,
                      fields: allOff,
                    };
                    setPhotoReportConfig(next);
                    saveEquipmentPhotoReportConfig(next);
                  }}
                  className="text-slate-500 hover:text-rose-600 underline cursor-pointer"
                >
                  ไม่แสดงข้อความ
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {EQUIPMENT_PHOTO_FIELD_OPTIONS.map((opt) => {
                const isChecked = photoReportConfig.fields[opt.key];
                return (
                  <label
                    key={opt.key}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border cursor-pointer transition-colors ${
                      isChecked
                        ? 'bg-indigo-50/70 border-indigo-300 text-indigo-950 font-semibold'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleTogglePhotoFieldInConfig(opt.key)}
                      className="rounded accent-indigo-600 cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="truncate">{opt.label}</div>
                      {opt.hint && (
                        <div className="text-[10px] font-normal text-slate-400">{opt.hint}</div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Live Card Preview */}
          {showPhotosInReport &&
            (photoReportConfig.showBeforePhoto || photoReportConfig.showAfterPhoto) && (
              <div className="space-y-1.5 pt-3 border-t border-slate-200">
                <div className="text-[11px] font-semibold text-slate-500">
                  ตัวอย่างการแสดงผลในหน้ารายงานภาพถ่าย
                </div>
                {(() => {
                  const sampleItem: Equipment = filteredItems[0] || {
                    id: 'preview-sample',
                    projectId,
                    systemType: 'CCTV',
                    deviceType: 'กล้องวงจรปิด IP Camera 4K Dome',
                    brand: 'Hikvision',
                    model: 'DS-2CD2186G2-IS',
                    details: 'ความละเอียด 8MP PoE รองรับ AI ตรวจจับบุคคล',
                    serialNumber: 'SN-HKV-882001',
                    assetNumber: 'AST-CCTV-69001',
                    installationArea: 'อาคาร A - ชั้น 1',
                    location: 'โถงลิฟต์ ชั้น 1',
                    status: 'Passed',
                  };
                  const showBoth =
                    photoReportConfig.showBeforePhoto && photoReportConfig.showAfterPhoto;
                  return (
                    <div className="border border-slate-300 rounded-lg overflow-hidden bg-white">
                      <EquipmentPhotoInfoBar
                        item={sampleItem}
                        itemNumber={1}
                        fields={photoReportConfig.fields}
                      />
                      <div
                        className={`grid ${
                          showBoth ? 'grid-cols-2 divide-x divide-slate-200' : 'grid-cols-1'
                        }`}
                      >
                        {photoReportConfig.showBeforePhoto && (
                          <div className="p-2 text-center">
                            <div className="text-[10px] font-bold text-blue-900 mb-1">
                              รูปก่อนติดตั้ง (PRE-INSTALLATION)
                            </div>
                            {sampleItem.beforeImage ? (
                              <img
                                src={sampleItem.beforeImage}
                                alt="ตัวอย่างรูปก่อนติดตั้ง"
                                className="h-24 w-full object-contain bg-slate-50 rounded border border-slate-200"
                              />
                            ) : (
                              <div className="h-24 w-full bg-slate-50 border border-dashed border-slate-300 rounded flex items-center justify-center text-[10px] text-slate-400">
                                พื้นที่แสดงรูปก่อนติดตั้ง
                              </div>
                            )}
                          </div>
                        )}
                        {photoReportConfig.showAfterPhoto && (
                          <div className="p-2 text-center">
                            <div className="text-[10px] font-bold text-emerald-800 mb-1">
                              รูปหลังติดตั้ง (POST-INSTALLATION)
                            </div>
                            {sampleItem.afterImage ? (
                              <img
                                src={sampleItem.afterImage}
                                alt="ตัวอย่างรูปหลังติดตั้ง"
                                className="h-24 w-full object-contain bg-slate-50 rounded border border-slate-200"
                              />
                            ) : (
                              <div className="h-24 w-full bg-slate-50 border border-dashed border-slate-300 rounded flex items-center justify-center text-[10px] text-slate-400">
                                พื้นที่แสดงรูปหลังติดตั้ง
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setIsPhotoReportModalOpen(false);
                onOpenA4Report(
                  baseFilteredItems,
                  showAssetNumber,
                  showPhotosInReport &&
                    (photoReportConfig.showBeforePhoto || photoReportConfig.showAfterPhoto),
                  {
                    initialLocationFilter: selectedLocation,
                    initialGroupByLocation: groupByLocation,
                  }
                );
              }}
              className="px-3.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-teal-600" />
              <span>เปิดดูรายงาน A4 แนวตั้งทันที</span>
            </button>
            <button
              type="button"
              onClick={() => setIsPhotoReportModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap"
            >
              บันทึกการตั้งค่า
            </button>
          </div>
        </div>
      </Modal>

      {/* Serial Number Pool Manager Modal */}
      <SerialNumberManagerModal
        isOpen={isSerialPoolOpen}
        onClose={() => setIsSerialPoolOpen(false)}
        projectId={projectId}
        onRefresh={onRefresh}
        onSelectSerialForEquipment={(serialItem) => {
          if (!isModalOpen) {
            handleOpenAdd();
          }
          handleSelectSerialFromPool(serialItem);
        }}
      />
    </div>
  );
};
