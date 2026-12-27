import { Equipment } from '../types';

export const UNSPECIFIED_LOCATION_KEY = '__UNSPECIFIED_LOCATION__';
export const UNSPECIFIED_LOCATION_LABEL = 'ยังไม่ระบุพื้นที่ติดตั้ง';

export interface LocationOption {
  key: string;
  label: string;
  count: number;
}

export interface EquipmentLocationGroup<T = Equipment> {
  key: string;
  label: string;
  items: T[];
}

export function normalizeLocationKey(location?: string): string {
  const trimmed = (location || '').trim();
  return trimmed.length > 0 ? trimmed : UNSPECIFIED_LOCATION_KEY;
}

export function getLocationLabel(key: string): string {
  if (!key || key === UNSPECIFIED_LOCATION_KEY) {
    return UNSPECIFIED_LOCATION_LABEL;
  }
  return key;
}

export function compareLocationKeys(a: string, b: string): number {
  if (a === b) return 0;
  if (a === UNSPECIFIED_LOCATION_KEY) return 1;
  if (b === UNSPECIFIED_LOCATION_KEY) return -1;
  return a.localeCompare(b, 'th', { numeric: true, sensitivity: 'base' });
}

export function extractLocationOptions(
  items: { installationArea?: string }[]
): LocationOption[] {
  const countMap = new Map<string, number>();
  items.forEach((item) => {
    const key = normalizeLocationKey(item.installationArea);
    countMap.set(key, (countMap.get(key) || 0) + 1);
  });

  return Array.from(countMap.entries())
    .sort(([keyA], [keyB]) => compareLocationKeys(keyA, keyB))
    .map(([key, count]) => ({
      key,
      label: getLocationLabel(key),
      count,
    }));
}

export function filterEquipmentByLocation<T extends { installationArea?: string }>(
  items: T[],
  selectedLocation: string
): T[] {
  if (!selectedLocation || selectedLocation === 'ALL') {
    return items;
  }
  return items.filter(
    (item) => normalizeLocationKey(item.installationArea) === selectedLocation
  );
}

export function groupEquipmentByLocation<T extends { installationArea?: string }>(
  items: T[]
): EquipmentLocationGroup<T>[] {
  return groupItemsByLocation<T>(items, (item) => item.installationArea);
}

export function groupItemsByLocation<T>(
  items: T[],
  getLocation: (item: T) => string | undefined
): EquipmentLocationGroup<T>[] {
  const map = new Map<string, T[]>();
  items.forEach((item) => {
    const key = normalizeLocationKey(getLocation(item));
    const list = map.get(key);
    if (list) {
      list.push(item);
    } else {
      map.set(key, [item]);
    }
  });

  return Array.from(map.entries())
    .sort(([keyA], [keyB]) => compareLocationKeys(keyA, keyB))
    .map(([key, groupItems]) => ({
      key,
      label: getLocationLabel(key),
      items: groupItems,
    }));
}
