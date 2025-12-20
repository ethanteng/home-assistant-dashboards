// Home Assistant API client

import axios, { AxiosInstance } from 'axios';
import { HAEntity, NormalizedEntity, ServiceCall, ServicesResponse } from '../types';

const HA_BASE_URL = process.env.HA_BASE_URL || 'http://homeassistant.local:8123';
const HA_TOKEN = process.env.HA_TOKEN;

if (!HA_TOKEN) {
  console.warn('Warning: HA_TOKEN environment variable is not set');
}

const client: AxiosInstance = axios.create({
  baseURL: HA_BASE_URL,
  headers: {
    'Authorization': `Bearer ${HA_TOKEN}`,
    'Content-Type': 'application/json',
  },
});

export async function getStates(): Promise<HAEntity[]> {
  try {
    const response = await client.get<HAEntity[]>('/api/states');
    return response.data;
  } catch (error) {
    console.error('Error fetching states from Home Assistant:', error);
    throw new Error('Failed to fetch states from Home Assistant');
  }
}

export async function getEntityState(entityId: string): Promise<HAEntity> {
  try {
    const response = await client.get<HAEntity>(`/api/states/${entityId}`);
    return response.data;
  } catch (error) {
    console.error(`Error fetching state for ${entityId} from Home Assistant:`, error);
    throw new Error(`Failed to fetch state for ${entityId}`);
  }
}

export async function getServices(): Promise<ServicesResponse> {
  try {
    // Call Home Assistant's /api/services endpoint
    const response = await client.get<any>('/api/services');
    const data = response.data;
    
    console.log('[getServices] Response type:', typeof data, 'Is array:', Array.isArray(data));
    if (Array.isArray(data) && data.length > 0) {
      console.log('[getServices] First item:', JSON.stringify(data[0]));
    }
    
    // Handle different response formats
    // Format 1: Array of { domain: string, services: object } or { domain: string, services: string[] }
    if (Array.isArray(data)) {
      const servicesResponse: ServicesResponse = {};
      data.forEach(({ domain, services }: { domain: string; services: any }) => {
        if (domain) {
          servicesResponse[domain] = {};
          
          // Handle services as an object: { "turn_on": {...}, "turn_off": {...} }
          if (typeof services === 'object' && services !== null && !Array.isArray(services)) {
            for (const [serviceName, serviceDef] of Object.entries(services)) {
              const def = serviceDef as any;
              servicesResponse[domain][serviceName] = {
                description: def?.description || serviceName.replace(/_/g, ' '),
                fields: def?.fields,
              };
            }
          }
          // Handle services as an array: ["turn_on", "turn_off"]
          else if (Array.isArray(services)) {
            services.forEach(service => {
              servicesResponse[domain][service] = {
                description: service.replace(/_/g, ' '),
              };
            });
          }
        }
      });
      console.log('[getServices] Transformed to', Object.keys(servicesResponse).length, 'domains');
      return servicesResponse;
    }
    
    // Format 2: Object with domain keys, each containing service objects
    // { "light": { "turn_on": {...}, "turn_off": {...} } }
    if (typeof data === 'object' && data !== null) {
      const servicesResponse: ServicesResponse = {};
      for (const [domain, services] of Object.entries(data)) {
        if (typeof services === 'object' && services !== null) {
          servicesResponse[domain] = {};
          for (const [serviceName, serviceDef] of Object.entries(services as Record<string, any>)) {
            servicesResponse[domain][serviceName] = {
              description: serviceDef?.description || serviceName.replace(/_/g, ' '),
              fields: serviceDef?.fields,
            };
          }
        }
      }
      return servicesResponse;
    }
    
    // If we get here, the format is unexpected
    console.error('Unexpected services response format:', typeof data, data);
    throw new Error('Unexpected services response format from Home Assistant');
  } catch (error: any) {
    console.error('Error fetching services from Home Assistant:', error);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    throw new Error('Failed to fetch services from Home Assistant');
  }
}

export async function getDevices(): Promise<any[]> {
  try {
    const response = await client.get<any[]>('/api/config/devices');
    return response.data;
  } catch (error) {
    console.error('Error fetching devices from Home Assistant:', error);
    throw new Error('Failed to fetch devices from Home Assistant');
  }
}

export async function callService(serviceCall: ServiceCall): Promise<any> {
  try {
    const { domain, service, target, data } = serviceCall;
    const url = `/api/services/${domain}/${service}`;
    
    // Home Assistant API expects entity_id and other fields directly in the payload
    // Merge target fields and data into a single payload object
    const payload: any = {};
    
    if (target) {
      // Flatten target.entity_id and target.area_id into the payload
      if (target.entity_id) {
        payload.entity_id = target.entity_id;
      }
      if (target.area_id) {
        payload.area_id = target.area_id;
      }
    }
    
    // Merge any additional data fields
    if (data) {
      Object.assign(payload, data);
    }
    
    const response = await client.post(url, payload);
    return response.data;
  } catch (error: any) {
    console.error('Error calling Home Assistant service:', error);
    const message = error.response?.data?.message || error.response?.data || error.message || 'Failed to call service';
    throw new Error(message);
  }
}

export async function getCameraSnapshot(entityId: string): Promise<Buffer> {
  try {
    const response = await client.get(`/api/camera_proxy/${entityId}`, {
      responseType: 'arraybuffer',
    });
    return Buffer.from(response.data);
  } catch (error) {
    console.error(`Error fetching camera snapshot for ${entityId}:`, error);
    throw new Error(`Failed to fetch camera snapshot for ${entityId}`);
  }
}

export function normalizeEntity(entity: HAEntity): NormalizedEntity {
  const [domain] = entity.entity_id.split('.');
  const name = entity.attributes.friendly_name || entity.entity_id;
  
  // Filter attributes to avoid huge blobs
  const importantAttributes: Record<string, any> = {};
  const importantKeys = [
    'device_class',
    'unit_of_measurement',
    'icon',
    'entity_picture',
    'supported_features',
    'code_format',
    'device_id',
    'friendly_name',
  ];
  
  for (const key of importantKeys) {
    if (key in entity.attributes) {
      importantAttributes[key] = entity.attributes[key];
    }
  }
  
  return {
    entity_id: entity.entity_id,
    domain,
    name,
    state: entity.state,
    attributes: importantAttributes,
  };
}

