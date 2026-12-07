import { ClickDoCustomer, ClickDoProject, Project } from '../types';
import { INITIAL_CLICKDO_CUSTOMERS, INITIAL_CLICKDO_PROJECTS } from '../data/clickDoData';
import { getApiBaseUrl } from './apiService';

const CLICKDO_KEYS = {
  CUSTOMERS: 'clickdo_app_customers',
  PROJECTS: 'clickdo_app_projects',
  LAST_SYNC: 'clickdo_last_sync_timestamp',
};

function getStoredItem<T>(key: string, fallback: T): T {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch (err) {
    console.error(`[clickDoService] Error reading ${key}:`, err);
    return fallback;
  }
}

function setStoredItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`[clickDoService] Error saving ${key}:`, err);
  }
}

export const clickDoService = {
  /**
   * รับรายชื่อลูกค้าทั้งหมดจากฐานข้อมูลแอป Click Do
   */
  getCustomers(): ClickDoCustomer[] {
    const customers = getStoredItem<ClickDoCustomer[]>(CLICKDO_KEYS.CUSTOMERS, []);
    if (!customers || customers.length === 0) {
      setStoredItem(CLICKDO_KEYS.CUSTOMERS, INITIAL_CLICKDO_CUSTOMERS);
      return INITIAL_CLICKDO_CUSTOMERS;
    }
    return customers;
  },

  /**
   * รับรายชื่อโครงการทั้งหมดจากฐานข้อมูลแอป Click Do
   */
  getProjects(): ClickDoProject[] {
    const projects = getStoredItem<ClickDoProject[]>(CLICKDO_KEYS.PROJECTS, []);
    if (!projects || projects.length === 0) {
      setStoredItem(CLICKDO_KEYS.PROJECTS, INITIAL_CLICKDO_PROJECTS);
      return INITIAL_CLICKDO_PROJECTS;
    }
    return projects;
  },

  /**
   * ค้นหาลูกค้าตาม ID
   */
  getCustomerById(id: string): ClickDoCustomer | undefined {
    return this.getCustomers().find((c) => c.id === id || c.customerCode === id);
  },

  /**
   * ค้นหาโครงการ Click Do ตาม ID หรือรหัสโครงการ
   */
  getProjectById(id: string): ClickDoProject | undefined {
    return this.getProjects().find((p) => p.id === id || p.projectCode === id);
  },

  /**
   * บันทึกหรืออัปเดตข้อมูลลูกค้าในฐานข้อมูล Click Do
   */
  saveCustomer(customer: ClickDoCustomer): void {
    const current = this.getCustomers();
    const index = current.findIndex((c) => c.id === customer.id);
    let updated: ClickDoCustomer[];
    if (index >= 0) {
      updated = [...current];
      updated[index] = customer;
    } else {
      updated = [customer, ...current];
    }
    setStoredItem(CLICKDO_KEYS.CUSTOMERS, updated);
  },

  /**
   * บันทึกหรืออัปเดตโครงการในฐานข้อมูล Click Do
   */
  saveProject(project: ClickDoProject): void {
    const current = this.getProjects();
    const index = current.findIndex((p) => p.id === project.id);
    let updated: ClickDoProject[];
    if (index >= 0) {
      updated = [...current];
      updated[index] = project;
    } else {
      updated = [project, ...current];
    }
    setStoredItem(CLICKDO_KEYS.PROJECTS, updated);
  },

  /**
   * รับเวลาซิงค์ข้อมูลล่าสุด
   */
  getLastSyncTime(): string | null {
    return localStorage.getItem(CLICKDO_KEYS.LAST_SYNC);
  },

  /**
   * ซิงค์ข้อมูลกับ REST API เซิร์ฟเวอร์ของ Click Do
   */
  async syncWithClickDoApi(): Promise<{
    success: boolean;
    message: string;
    customersCount: number;
    projectsCount: number;
    source: 'api' | 'local_database';
  }> {
    const baseUrl = getApiBaseUrl();
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      // Try fetching Click Do customer/project endpoints
      const response = await fetch(`${baseUrl}/clickdo/projects`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        const serverProjects: ClickDoProject[] = Array.isArray(data) ? data : data.projects || [];
        if (serverProjects.length > 0) {
          setStoredItem(CLICKDO_KEYS.PROJECTS, serverProjects);
        }

        const now = new Date().toLocaleString('th-TH');
        localStorage.setItem(CLICKDO_KEYS.LAST_SYNC, now);

        return {
          success: true,
          message: `ซิงค์ข้อมูลสำเร็จจากเซิร์ฟเวอร์ Click Do API (${baseUrl})`,
          customersCount: this.getCustomers().length,
          projectsCount: this.getProjects().length,
          source: 'api',
        };
      }
    } catch {
      // Fallback to local persistent cache
    }

    const now = new Date().toLocaleString('th-TH');
    localStorage.setItem(CLICKDO_KEYS.LAST_SYNC, now);

    return {
      success: true,
      message: 'ใช้ฐานข้อมูลอ้างอิง Click Do ในเครื่อง (Local Cache พร้อมใช้งาน)',
      customersCount: this.getCustomers().length,
      projectsCount: this.getProjects().length,
      source: 'local_database',
    };
  },

  /**
   * แปลง Click Do Project ให้เป็นโครงสร้างข้อมูลสำหรับสร้างโครงการคอมมิสชันนิ่งใหม่
   */
  mapToCommissioningProject(cdProject: ClickDoProject): Partial<Project> {
    const today = new Date().toISOString().split('T')[0];
    return {
      projectName: cdProject.projectName,
      clientName: cdProject.customerName,
      installationSite: cdProject.siteLocation,
      projectCode: cdProject.projectCode,
      engineerName: cdProject.projectManager,
      commissioningDate: cdProject.targetCommissioningDate || today,
      status: 'In Progress',
      notes: `[อ้างอิงจากฐานข้อมูลแอป Click Do]\nรหัสโครงการ Click Do: ${cdProject.projectCode} (สัญญา: ${cdProject.contractNumber})\nขอบเขตระบบงาน: ${cdProject.scopes.join(', ')}\nงบประมาณ: ${cdProject.budget}\n${cdProject.notes || ''}`,
      clickDoProjectId: cdProject.id,
      clickDoCustomerId: cdProject.customerId,
      clickDoProjectCode: cdProject.projectCode,
      clickDoSyncDate: today,
    };
  },

  /**
   * ตรวจสอบว่าโครงการใน Click Do ถูกนำเข้าสู่ระบบคอมมิสชันนิ่งแล้วหรือไม่
   */
  isProjectImported(cdProjectId: string, existingCommissioningProjects: Project[]): Project | undefined {
    return existingCommissioningProjects.find(
      (p) => p.clickDoProjectId === cdProjectId || p.projectCode === cdProjectId
    );
  },

  /**
   * รีเซ็ตฐานข้อมูล Click Do กลับเป็นค่าเริ่มต้น
   */
  resetToDefaults(): void {
    setStoredItem(CLICKDO_KEYS.CUSTOMERS, INITIAL_CLICKDO_CUSTOMERS);
    setStoredItem(CLICKDO_KEYS.PROJECTS, INITIAL_CLICKDO_PROJECTS);
  },
};
