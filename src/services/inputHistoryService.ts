// Service for storing previously typed phrases per field/globally and providing
// Thai + Engineering spellcheck corrections & autocomplete suggestions.

export interface HistoryEntry {
  text: string;
  count: number;
  lastUsed: number;
}

export interface InputHistoryStore {
  byField: Record<string, HistoryEntry[]>;
  global: HistoryEntry[];
  spellcheckEnabled: boolean;
}

export interface InputSuggestion {
  text: string;
  source: 'spell' | 'field_history' | 'global_history' | 'project_data' | 'dictionary';
  replaceMode: 'full' | 'token';
  originalToken?: string;
  canDelete?: boolean;
}

const HISTORY_STORAGE_KEY = 'commissioning_input_history_v1';
const MAX_FIELD_ITEMS = 40;
const MAX_GLOBAL_ITEMS = 350;

// Common Thai & English typos mapped directly to accurate spelling
const COMMON_TYPO_MAP: Record<string, string> = {
  // Thai common engineering & general typos
  ก้องวงจรปิด: 'กล้องวงจรปิด',
  กล้องวงจรปิ: 'กล้องวงจรปิด',
  กล้องวงจรปิต: 'กล้องวงจรปิด',
  ตู้แรค: 'ตู้แร็ค',
  ตู้แร็ก: 'ตู้แร็ค',
  ห้องประชม: 'ห้องประชุม',
  ห้องประชุท: 'ห้องประชุม',
  จุดติดตัง: 'จุดติดตั้ง',
  จุดติดตั่ง: 'จุดติดตั้ง',
  ติดตัง: 'ติดตั้ง',
  ติดตั่ง: 'ติดตั้ง',
  อุปกรณ: 'อุปกรณ์',
  อุปกร์: 'อุปกรณ์',
  อุปกร์ณ: 'อุปกรณ์',
  เรียบรอย: 'เรียบร้อย',
  เรียบร้อน: 'เรียบร้อย',
  สัญญาน: 'สัญญาณ',
  สัญญานณ: 'สัญญาณ',
  เครืองบันทึก: 'เครื่องบันทึก',
  เครื่องบันทึ: 'เครื่องบันทึก',
  สวิตซ: 'สวิตช์เครือข่าย',
  สวิทช์: 'สวิตช์เครือข่าย',
  สวิตช: 'สวิตช์เครือข่าย',
  เครือข่ย: 'เครือข่าย',
  เครือขาย: 'เครือข่าย',
  อินเตอรเนต: 'อินเทอร์เน็ต',
  อินเทอร์เนต: 'อินเทอร์เน็ต',
  อินเตอร์เน็ต: 'อินเทอร์เน็ต',
  คอนโทรเลอร์: 'คอนโทรลเลอร์',
  ไมโครโฟร: 'ไมโครโฟน',
  ไมโครโฟนประธานน: 'ไมโครโฟนประธาน',
  กลอนแม่เหลก: 'กลอนแม่เหล็กไฟฟ้า',
  เพลิงใหม้: 'เพลิงไหม้',
  เพลิงไหม: 'เพลิงไหม้',
  โปรเจค: 'โครงการ',
  โครงกา: 'โครงการ',
  คอมมิชชั่นนิ่ง: 'คอมมิสชันนิ่ง',
  คอมมิชชันนิ่ง: 'คอมมิสชันนิ่ง',
  ผู้ดำเนินงา: 'ผู้ดำเนินงานโครงการ',
  ผู้ตรวจสอ: 'ผู้ตรวจสอบและตั้งค่าระบบ',
  ครุภัณฑ: 'ครุภัณฑ์',
  ครุพัน: 'ครุภัณฑ์',
  ซีเรียลนัมเบอร: 'ซีเรียลนัมเบอร์',
  รายละเอีย: 'รายละเอียด',
  รายระเอียด: 'รายละเอียด',
  ตำแหน่งติดตัง: 'ตำแหน่งติดตั้ง',
  ประตทางเข้า: 'ประตูทางเข้า',
  ประตูทางเข้: 'ประตูทางเข้า',
  โถงทางเดิ: 'โถงทางเดิน',
  ลานจอดร: 'ลานจอดรถ',
  ห้องเซิฟเวอร์: 'ห้องเซิร์ฟเวอร์',
  ห้องเซิฟเวอ: 'ห้องเซิร์ฟเวอร์',
  ห้องควบคุ: 'ห้องควบคุม',
  ลำโพงติดเพดา: 'ลำโพงติดเพดาน',
  ลำโพงติดผนั: 'ลำโพงติดผนัง',
  เชื่อมตอ: 'เชื่อมต่อ',
  เชื่อมต่อแลว: 'เชื่อมต่อแล้ว',
  ผ่านการทดสอ: 'ผ่านการทดสอบ',
  ปกต: 'ปกติ',
  ส่งมอ: 'ส่งมอบงานเรียบร้อย',
  หมายเหต: 'หมายเหตุ',
  // English engineering & IT typos
  swich: 'Switch',
  swtich: 'Switch',
  siwtch: 'Switch',
  camra: 'Camera',
  cemera: 'Camera',
  camrea: 'Camera',
  recoder: 'Recorder',
  reocrder: 'Recorder',
  acess: 'Access',
  acces: 'Access',
  netwrok: 'Network',
  netowrk: 'Network',
  routre: 'Router',
  roter: 'Router',
  firwall: 'Firewall',
  firewal: 'Firewall',
  passwrod: 'Password',
  pasword: 'Password',
  channle: 'Channel',
  chanel: 'Channel',
  conect: 'Connected',
  conected: 'Connected',
  pased: 'Passed',
  pendng: 'Pending',
  faild: 'Failed',
  confernce: 'Conference',
  confrence: 'Conference',
  speker: 'Speaker',
  microphon: 'Microphone',
  detecter: 'Detector',
  detecor: 'Detector',
  controler: 'Controller',
  serail: 'Serial',
  locaton: 'Location',
  buliding: 'Building',
  floot: 'Floor',
};

// Curated Thai & English domain terms for commissioning & building systems
export const THAI_ENGINEERING_DICTIONARY: string[] = [
  // Equipment & systems
  'กล้องวงจรปิด',
  'กล้องวงจรปิด IP Camera',
  'กล้องโดม (Dome Camera)',
  'กล้องกระบอก (Bullet Camera)',
  'กล้องหมุนรอบทิศทาง (PTZ Camera)',
  'เครื่องบันทึกภาพ NVR',
  'สวิตช์เครือข่าย (Network Switch)',
  'สวิตช์จ่ายไฟ PoE Switch',
  'อุปกรณ์กระจายสัญญาณ Access Point',
  'ตู้แร็ค (Rack Cabinet)',
  'ตู้ควบคุมระบบ (Control Panel)',
  'ตู้ควบคุม Fire Alarm (FACP)',
  'หัวอ่านบัตร (Card Reader)',
  'เครื่องสแกนใบหน้า (Face Scan)',
  'กลอนแม่เหล็กไฟฟ้า (EM Lock)',
  'ปุ่มกดออก (Exit Switch)',
  'ชุดควบคุมประตู (Access Controller)',
  'ลำโพงติดเพดาน (Ceiling Speaker)',
  'ลำโพงติดผนัง (Wall Speaker)',
  'ลำโพงฮอร์น (Horn Speaker)',
  'เครื่องขยายเสียง (Amplifier)',
  'เครื่องควบคุมชุดประชุม',
  'ไมโครโฟนประธาน (Chairman Unit)',
  'ไมโครโฟนผู้ร่วมประชุม (Delegate Unit)',
  'อุปกรณ์ตรวจจับควัน (Smoke Detector)',
  'อุปกรณ์ตรวจจับความร้อน (Heat Detector)',
  'อุปกรณ์แจ้งเหตุด้วยมือ (Manual Call Point)',
  'กระดิ่งแจ้งเหตุเพลิงไหม้ (Alarm Bell)',
  'เครื่องสำรองไฟ UPS',
  'สายสัญญาณ LAN CAT6',
  'สายสัญญาณ Fiber Optic',
  // Locations
  'ห้องเซิร์ฟเวอร์ (Server Room)',
  'ห้องควบคุม (Control Room)',
  'ห้องประชุมใหญ่',
  'ห้องประชุมย่อย',
  'โถงทางเดิน',
  'ทางเข้าหลัก',
  'ประตูทางเข้า',
  'ประตูทางออก',
  'ลานจอดรถ',
  'อาคารสำนักงาน',
  'ชั้น 1',
  'ชั้น 2',
  'ชั้น 3',
  'ชั้น 4',
  'ชั้น 5',
  'ชั้นดาดฟ้า',
  'หน้าลิฟต์โดยสาร',
  'บันไดหนีไฟ',
  'ป้อมรักษาความปลอดภัย',
  'เคาน์เตอร์ประชาสัมพันธ์',
  // Details, testing & handover notes
  'ติดตั้งเรียบร้อยแล้ว',
  'ทดสอบการทำงานปกติ',
  'ผ่านการทดสอบและพร้อมใช้งาน',
  'ภาพคมชัด มุมมองถูกต้องตามแบบ',
  'บันทึกภาพและดูย้อนหลังได้ปกติ',
  'สัญญาณเสียงดังชัดเจน ไม่มีเสียงหอน',
  'เชื่อมต่อระบบเครือข่ายปกติ',
  'ปลดล็อกอัตโนมัติเมื่อเกิดเหตุเพลิงไหม้',
  'เข้าสายและติดป้ายกำกับเรียบร้อย',
  'ตั้งค่า IP Address และ VLAN เรียบร้อย',
  'ตรวจสอบสัญญาณ Wi-Fi ครอบคลุมพื้นที่ปกติ',
  'ส่งมอบงานเรียบร้อย',
  'รอตรวจสอบเพิ่มเติม',
  // Roles
  'ผู้ดำเนินงานโครงการ',
  'ผู้ตรวจสอบและตั้งค่าระบบ',
  'ผู้ตรวจรับงาน',
];

const DEFAULT_STORE: InputHistoryStore = {
  byField: {},
  global: [],
  spellcheckEnabled: true,
};

let cachedProjectTerms: { terms: string[]; fetchedAt: number } | null = null;

function loadStore(): InputHistoryStore {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STORE, byField: {}, global: [] };
    const parsed = JSON.parse(raw) as Partial<InputHistoryStore>;
    return {
      byField: parsed.byField && typeof parsed.byField === 'object' ? parsed.byField : {},
      global: Array.isArray(parsed.global) ? parsed.global : [],
      spellcheckEnabled:
        typeof parsed.spellcheckEnabled === 'boolean' ? parsed.spellcheckEnabled : true,
    };
  } catch {
    return { ...DEFAULT_STORE, byField: {}, global: [] };
  }
}

function saveStore(store: InputHistoryStore): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

function upsertEntry(list: HistoryEntry[], text: string, maxLen: number): HistoryEntry[] {
  const now = Date.now();
  const normalizedLower = text.toLowerCase();
  const existingIdx = list.findIndex((item) => item.text.toLowerCase() === normalizedLower);
  const next = [...list];

  if (existingIdx >= 0) {
    next[existingIdx] = {
      text,
      count: next[existingIdx].count + 1,
      lastUsed: now,
    };
  } else {
    next.unshift({ text, count: 1, lastUsed: now });
  }

  next.sort((a, b) => {
    // Prioritize recency combined with usage count
    const scoreA = a.count * 2 + (now - a.lastUsed < 1000 * 60 * 60 * 24 * 7 ? 3 : 0);
    const scoreB = b.count * 2 + (now - b.lastUsed < 1000 * 60 * 60 * 24 * 7 ? 3 : 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.lastUsed - a.lastUsed;
  });

  return next.slice(0, maxLen);
}

// Fast Damerau-Levenshtein distance with early exit threshold
function damerauLevenshtein(a: string, b: string, maxDist = 2): number {
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  const dp: number[][] = Array.from({ length: lenA + 1 }, () => new Array(lenB + 1).fill(0));
  for (let i = 0; i <= lenA; i++) dp[i][0] = i;
  for (let j = 0; j <= lenB; j++) dp[0][j] = j;

  for (let i = 1; i <= lenA; i++) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }

  return dp[lenA][lenB];
}

// Harvest existing useful text values already stored in the app's localStorage
function getHarvestedProjectTerms(): string[] {
  const now = Date.now();
  if (cachedProjectTerms && now - cachedProjectTerms.fetchedAt < 25000) {
    return cachedProjectTerms.terms;
  }

  const candidateFields = new Set([
    'projectName',
    'clientName',
    'installationSite',
    'projectManager',
    'inspectorName',
    'engineerName',
    'deviceType',
    'brand',
    'model',
    'details',
    'location',
    'notes',
    'cameraName',
    'recorderName',
    'doorName',
    'zone',
    'panelName',
    'switchName',
    'connectedDevice',
    'apName',
    'hostname',
    'ssid',
    'zoneName',
    'roomName',
    'description',
    'vlanName',
    'deviceName',
  ]);

  const found = new Set<string>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('commissioning_') || key === HISTORY_STORAGE_KEY) continue;
      const raw = localStorage.getItem(key);
      if (!raw || raw.length > 500000) continue;
      if (raw[0] !== '[' && raw[0] !== '{') continue;

      try {
        const parsed = JSON.parse(raw);
        const items = Array.isArray(parsed) ? parsed : [parsed];
        for (const obj of items) {
          if (!obj || typeof obj !== 'object') continue;
          for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
            if (typeof v === 'string' && candidateFields.has(k)) {
              const trimmed = v.trim();
              if (trimmed.length >= 2 && trimmed.length <= 120 && !trimmed.startsWith('data:image')) {
                found.add(trimmed);
              }
            }
          }
        }
      } catch {
        // skip non-JSON keys
      }
    }
  } catch {
    // ignore storage read errors
  }

  const terms = Array.from(found).slice(0, 300);
  cachedProjectTerms = { terms, fetchedAt: now };
  return terms;
}

export const InputHistoryService = {
  isSpellcheckEnabled(): boolean {
    return loadStore().spellcheckEnabled;
  },

  setSpellcheckEnabled(enabled: boolean): void {
    const store = loadStore();
    store.spellcheckEnabled = enabled;
    saveStore(store);
  },

  recordInput(fieldKey: string, rawValue: string): void {
    const trimmed = rawValue.trim();
    if (trimmed.length < 2 || trimmed.length > 180) return;
    // Skip pure numbers or data URLs
    if (/^\d+$/.test(trimmed) || trimmed.startsWith('data:')) return;

    const store = loadStore();
    const safeFieldKey = (fieldKey || 'general').trim().toLowerCase().slice(0, 60);

    // Record full phrase
    store.byField[safeFieldKey] = upsertEntry(
      store.byField[safeFieldKey] || [],
      trimmed,
      MAX_FIELD_ITEMS
    );
    store.global = upsertEntry(store.global, trimmed, MAX_GLOBAL_ITEMS);

    // For multiline text, also store each meaningful line individually
    if (trimmed.includes('\n')) {
      const lines = trimmed
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length >= 3 && l.length <= 120);
      for (const line of lines.slice(0, 6)) {
        store.byField[safeFieldKey] = upsertEntry(
          store.byField[safeFieldKey] || [],
          line,
          MAX_FIELD_ITEMS
        );
        store.global = upsertEntry(store.global, line, MAX_GLOBAL_ITEMS);
      }
    }

    saveStore(store);
    cachedProjectTerms = null;
  },

  removeHistoryItem(fieldKey: string, text: string): void {
    const store = loadStore();
    const lower = text.toLowerCase();
    const safeFieldKey = (fieldKey || 'general').trim().toLowerCase().slice(0, 60);

    if (store.byField[safeFieldKey]) {
      store.byField[safeFieldKey] = store.byField[safeFieldKey].filter(
        (e) => e.text.toLowerCase() !== lower
      );
    }
    store.global = store.global.filter((e) => e.text.toLowerCase() !== lower);
    saveStore(store);
  },

  clearAllHistory(): void {
    const store = loadStore();
    saveStore({
      byField: {},
      global: [],
      spellcheckEnabled: store.spellcheckEnabled,
    });
  },

  getSuggestions(
    fieldKey: string,
    fullValue: string,
    activeToken: string,
    isTextarea: boolean
  ): InputSuggestion[] {
    const store = loadStore();
    const safeFieldKey = (fieldKey || 'general').trim().toLowerCase().slice(0, 60);
    const fieldEntries = store.byField[safeFieldKey] || [];
    const globalEntries = store.global || [];
    const projectTerms = getHarvestedProjectTerms();

    const query = fullValue.trim();
    const queryLower = query.toLowerCase();
    const token = activeToken.trim();
    const tokenLower = token.toLowerCase();

    const results: InputSuggestion[] = [];
    const seen = new Set<string>();

    const pushUnique = (item: InputSuggestion) => {
      const key = item.text.toLowerCase();
      if (seen.has(key)) return;
      if (item.replaceMode === 'full' && key === queryLower) return;
      if (item.replaceMode === 'token' && key === tokenLower) return;
      seen.add(key);
      results.push(item);
    };

    // CASE A: Input is empty -> show most useful previously typed items for THIS field
    if (!query) {
      for (const entry of fieldEntries.slice(0, 6)) {
        pushUnique({
          text: entry.text,
          source: 'field_history',
          replaceMode: 'full',
          canDelete: true,
        });
      }
      return results;
    }

    // 1. Spellcheck & Typo Corrections (active token or full query)
    if (store.spellcheckEnabled && tokenLower.length >= 3) {
      // Direct common typo dictionary match
      const directCorrection = COMMON_TYPO_MAP[tokenLower] || COMMON_TYPO_MAP[queryLower];
      if (directCorrection) {
        const matchedFull = Boolean(COMMON_TYPO_MAP[queryLower]);
        pushUnique({
          text: directCorrection,
          source: 'spell',
          replaceMode: matchedFull && !isTextarea ? 'full' : 'token',
          originalToken: matchedFull ? query : token,
        });
      }

      // Fuzzy Damerau-Levenshtein match against dictionary & typed history
      const spellPool = [
        ...fieldEntries.map((e) => e.text),
        ...globalEntries.map((e) => e.text),
        ...THAI_ENGINEERING_DICTIONARY,
      ];
      const maxAllowedDist = tokenLower.length >= 6 ? 2 : 1;
      const fuzzyMatches: Array<{ text: string; dist: number }> = [];

      // Check if token already matches a known word exactly; if so, skip fuzzy correction
      const isExactKnown = spellPool.some((w) => w.toLowerCase() === tokenLower);
      if (!isExactKnown) {
        const checkedCandidates = new Set<string>();
        for (const candidate of spellPool) {
          // Compare both full candidate and first word of candidate
          const cLower = candidate.toLowerCase();
          if (checkedCandidates.has(cLower)) continue;
          checkedCandidates.add(cLower);

          if (cLower.includes(tokenLower) || tokenLower.includes(cLower)) continue;
          const dist = damerauLevenshtein(tokenLower, cLower, maxAllowedDist);
          if (dist >= 1 && dist <= maxAllowedDist) {
            fuzzyMatches.push({ text: candidate, dist });
          }
        }
        fuzzyMatches.sort((a, b) => a.dist - b.dist || a.text.length - b.text.length);
        for (const match of fuzzyMatches.slice(0, 2)) {
          pushUnique({
            text: match.text,
            source: 'spell',
            replaceMode: isTextarea ? 'token' : 'full',
            originalToken: token,
          });
        }
      }
    }

    // Helper for prefix-first, then substring matching
    const searchTermLower = isTextarea && tokenLower.length >= 2 ? tokenLower : queryLower;

    // 2. Field-specific previously typed history
    const fieldMatches = fieldEntries
      .filter((e) => e.text.toLowerCase().includes(searchTermLower))
      .sort((a, b) => {
        const aPref = a.text.toLowerCase().startsWith(searchTermLower) ? 1 : 0;
        const bPref = b.text.toLowerCase().startsWith(searchTermLower) ? 1 : 0;
        if (bPref !== aPref) return bPref - aPref;
        return b.count - a.count || b.lastUsed - a.lastUsed;
      });

    for (const entry of fieldMatches.slice(0, 4)) {
      pushUnique({
        text: entry.text,
        source: 'field_history',
        replaceMode: isTextarea && fullValue.includes('\n') ? 'token' : 'full',
        originalToken: token,
        canDelete: true,
      });
    }

    // 3. Global previously typed history
    const globalMatches = globalEntries
      .filter((e) => e.text.toLowerCase().includes(searchTermLower))
      .sort((a, b) => {
        const aPref = a.text.toLowerCase().startsWith(searchTermLower) ? 1 : 0;
        const bPref = b.text.toLowerCase().startsWith(searchTermLower) ? 1 : 0;
        if (bPref !== aPref) return bPref - aPref;
        return b.count - a.count || b.lastUsed - a.lastUsed;
      });

    for (const entry of globalMatches.slice(0, 3)) {
      pushUnique({
        text: entry.text,
        source: 'global_history',
        replaceMode: isTextarea ? 'token' : 'full',
        originalToken: token,
        canDelete: true,
      });
    }

    // 4. Existing project data values
    if (searchTermLower.length >= 2) {
      const projMatches = projectTerms
        .filter((t) => t.toLowerCase().includes(searchTermLower))
        .sort((a, b) => {
          const aPref = a.toLowerCase().startsWith(searchTermLower) ? 1 : 0;
          const bPref = b.toLowerCase().startsWith(searchTermLower) ? 1 : 0;
          return bPref - aPref || a.length - b.length;
        });

      for (const term of projMatches.slice(0, 3)) {
        pushUnique({
          text: term,
          source: 'project_data',
          replaceMode: isTextarea ? 'token' : 'full',
          originalToken: token,
        });
      }
    }

    // 5. Built-in Thai & Engineering vocabulary dictionary
    if (searchTermLower.length >= 2) {
      const dictMatches = THAI_ENGINEERING_DICTIONARY.filter((t) =>
        t.toLowerCase().includes(searchTermLower)
      ).sort((a, b) => {
        const aPref = a.toLowerCase().startsWith(searchTermLower) ? 1 : 0;
        const bPref = b.toLowerCase().startsWith(searchTermLower) ? 1 : 0;
        return bPref - aPref || a.length - b.length;
      });

      for (const term of dictMatches.slice(0, 3)) {
        pushUnique({
          text: term,
          source: 'dictionary',
          replaceMode: isTextarea ? 'token' : 'full',
          originalToken: token,
        });
      }
    }

    return results.slice(0, 7);
  },
};
