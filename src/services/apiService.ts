import { Project } from '../types';
import { StorageService } from './storageService';

// Default API Base URL as requested
// Default: http://192.168.1.250:3000/api
const DEFAULT_API_BASE_URL = 'http://winsecurity.myDS.me:3000/api';

// Allow reading from localStorage or env variable so IP can be easily configured/changed
export const getApiBaseUrl = (): string => {
  const envUrl = ((import.meta as unknown) as { env?: { VITE_API_BASE_URL?: string } }).env?.VITE_API_BASE_URL;
  return localStorage.getItem('custom_api_base_url') || envUrl || DEFAULT_API_BASE_URL;
};

export const setApiBaseUrl = (url: string): void => {
  if (url && url.trim()) {
    localStorage.setItem('custom_api_base_url', url.trim());
  } else {
    localStorage.removeItem('custom_api_base_url');
  }
};

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  source: 'api' | 'cache';
}

export const apiService = {
  /**
   * Get current API Base URL
   */
  getBaseUrl(): string {
    return getApiBaseUrl();
  },

  /**
   * Check API Connectivity
   */
  async checkHealth(): Promise<boolean> {
    const url = `${getApiBaseUrl()}/health`;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      return res.ok;
    } catch {
      return false;
    }
  },

  /**
   * 1. GET /projects - ดึงข้อมูลโปรเจกต์ทั้งหมด
   */
  async getProjects(): Promise<ApiResponse<Project[]>> {
    const url = `${getApiBaseUrl()}/projects`;

    // Prevent Mixed Content blocking/delay when opened directly over HTTPS in a web browser
    if (
      typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      url.startsWith('http://')
    ) {
      const cachedProjects = StorageService.getProjects();
      return {
        success: false,
        data: cachedProjects,
        message: 'ใช้งานผ่านโหมด Web Browser (HTTPS) — ซิงค์ข้อมูลผ่าน Firebase Cloud & Local Storage',
        source: 'cache',
      };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
      }

      const resData = await response.json();
      const projectsList: Project[] = Array.isArray(resData) ? resData : (resData.data || []);

      // Synchronize with local storage cache
      if (projectsList.length > 0) {
        projectsList.forEach(p => StorageService.saveProject(p));
      }

      return {
        success: true,
        data: projectsList,
        source: 'api',
      };
    } catch (error) {
      console.warn(`[apiService] Failed to fetch GET /projects from ${url}, falling back to LocalStorage cache:`, error);
      // Fallback to local storage data
      const cachedProjects = StorageService.getProjects();
      return {
        success: false,
        data: cachedProjects,
        message: error instanceof Error ? error.message : 'Cannot connect to REST API server',
        source: 'cache',
      };
    }
  },

  /**
   * 2. POST /projects - บันทึกข้อมูลโปรเจกต์ใหม่
   */
  async createProject(projectData: Partial<Project>): Promise<ApiResponse<Project>> {
    const url = `${getApiBaseUrl()}/projects`;
    
    const inspector = projectData.inspectorName || projectData.engineerName || '';
    const newProject: Project = {
      id: projectData.id || `proj-${Date.now()}`,
      projectName: projectData.projectName || 'โครงการใหม่',
      installedSystems:
        Array.isArray(projectData.installedSystems) && projectData.installedSystems.length > 0
          ? projectData.installedSystems
          : ['CCTV'],
      projectManager: projectData.projectManager || '',
      inspectorName: inspector,
      clientName: projectData.clientName || '',
      installationSite: projectData.installationSite || '',
      projectCode: projectData.projectCode || StorageService.generateNextProjectCode(),
      createdDate: new Date().toISOString().split('T')[0],
      updatedDate: new Date().toISOString().split('T')[0],
      engineerName: inspector,
      commissioningDate: projectData.commissioningDate || new Date().toISOString().split('T')[0],
      status: projectData.status || 'Draft',
      notes: projectData.notes || '',
    };

    // Save locally first for instant UI response and offline safety
    StorageService.saveProject(newProject);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(newProject),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
      }

      const resData = await response.json();
      const savedProject: Project = resData.data || resData || newProject;

      // Update local storage with response from server
      StorageService.saveProject(savedProject);

      return {
        success: true,
        data: savedProject,
        source: 'api',
      };
    } catch (error) {
      console.warn(`[apiService] Failed to send POST /projects to ${url}, saved in local cache:`, error);
      return {
        success: false,
        data: newProject,
        message: error instanceof Error ? error.message : 'Saved locally (API server offline)',
        source: 'cache',
      };
    }
  },

  /**
   * PUT /projects/:id - อัปเดตข้อมูลโปรเจกต์
   */
  async updateProject(project: Project): Promise<ApiResponse<Project>> {
    const url = `${getApiBaseUrl()}/projects/${project.id}`;
    const updated = {
      ...project,
      updatedDate: new Date().toISOString().split('T')[0],
    };

    StorageService.saveProject(updated);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(updated),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP Error ${response.status}`);
      }

      const resData = await response.json();
      return {
        success: true,
        data: resData.data || resData || updated,
        source: 'api',
      };
    } catch (error) {
      return {
        success: false,
        data: updated,
        message: error instanceof Error ? error.message : 'Updated locally',
        source: 'cache',
      };
    }
  },

  /**
   * DELETE /projects/:id - ลบข้อมูลโปรเจกต์
   */
  async deleteProject(id: string): Promise<ApiResponse<boolean>> {
    const url = `${getApiBaseUrl()}/projects/${id}`;

    StorageService.deleteProject(id);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Accept': 'application/json',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      return {
        success: response.ok,
        data: response.ok,
        source: 'api',
      };
    } catch (error) {
      return {
        success: false,
        data: true,
        message: 'Deleted locally',
        source: 'cache',
      };
    }
  },
};
