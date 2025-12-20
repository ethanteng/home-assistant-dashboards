// API client functions

import type { Entity, ServicesResponse, PinsData } from '../types';

const API_BASE = '/api';

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const fullUrl = `${API_BASE}${url}`;
  console.log(`[API] ${options?.method || 'GET'} ${fullUrl}`);
  
  try {
    const response = await fetch(fullUrl, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
    
    console.log(`[API] Response: ${response.status} ${response.statusText} for ${fullUrl}`);
    
    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorMessage;
      } catch {
        errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }
    
    return response.json();
  } catch (error: any) {
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
      throw new Error('Failed to connect to backend. Make sure the backend server is running. Run: cd backend && npm run dev');
    }
    if (error.message.includes('404')) {
      throw new Error('Backend endpoint not found. Make sure the backend server is running and the proxy is configured correctly.');
    }
    throw error;
  }
}

export async function getHealth(): Promise<{ ok: boolean }> {
  return fetchJSON('/health');
}

export async function getEntities(params?: {
  domains?: string;
  q?: string;
  include_all?: boolean;
}): Promise<Entity[]> {
  const searchParams = new URLSearchParams();
  if (params?.domains) searchParams.set('domains', params.domains);
  if (params?.q) searchParams.set('q', params.q);
  if (params?.include_all) searchParams.set('include_all', 'true');
  
  const query = searchParams.toString();
  return fetchJSON(`/discover/entities${query ? `?${query}` : ''}`);
}

export async function getServices(domain?: string): Promise<ServicesResponse> {
  const query = domain ? `?domain=${domain}` : '';
  return fetchJSON(`/discover/services${query}`);
}

export async function callService(data: {
  domain: string;
  service: string;
  target?: any;
  data?: any;
}): Promise<any> {
  return fetchJSON('/service', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getPins(): Promise<PinsData> {
  return fetchJSON('/pins');
}

export async function pinEntity(entityId: string): Promise<PinsData> {
  return fetchJSON('/pins/pin', {
    method: 'POST',
    body: JSON.stringify({ entity_id: entityId }),
  });
}

export async function unpinEntity(entityId: string): Promise<PinsData> {
  return fetchJSON('/pins/unpin', {
    method: 'POST',
    body: JSON.stringify({ entity_id: entityId }),
  });
}

export async function hideEntity(entityId: string): Promise<PinsData> {
  return fetchJSON('/pins/hide', {
    method: 'POST',
    body: JSON.stringify({ entity_id: entityId }),
  });
}

export async function unhideEntity(entityId: string): Promise<PinsData> {
  return fetchJSON('/pins/unhide', {
    method: 'POST',
    body: JSON.stringify({ entity_id: entityId }),
  });
}

// Legacy camera snapshot URL (backward compatibility)
export function getCameraSnapshotUrl(entityId: string): string {
  return `${API_BASE}/camera/snapshot/${entityId}`;
}

// New camera snapshot URL: returns single JPEG frame
export function getCameraSnapshotUrlNew(entityId: string): string {
  return `${API_BASE}/cameras/${entityId}/snapshot`;
}

// Camera stream URL: returns MJPEG live stream
export function getCameraStreamUrl(entityId: string): string {
  return `${API_BASE}/cameras/${entityId}/stream`;
}

export async function getDevices(): Promise<any[]> {
  return fetchJSON('/discover/devices');
}

export async function getEntityState(entityId: string): Promise<any> {
  return fetchJSON(`/discover/entities/${encodeURIComponent(entityId)}`);
}

