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

export async function getServices(): Promise<ServicesResponse> {
  try {
    // Home Assistant /api/services returns an array of { domain: string, services: string[] }
    const response = await client.get<Array<{ domain: string; services: string[] }>>('/api/services');
    
    // Transform array format to our ServicesResponse format
    const servicesResponse: ServicesResponse = {};
    response.data.forEach(({ domain, services }) => {
      servicesResponse[domain] = {};
      services.forEach(service => {
        servicesResponse[domain][service] = {
          description: service.replace(/_/g, ' '),
        };
      });
    });
    
    return servicesResponse;
  } catch (error) {
    console.error('Error fetching services from Home Assistant:', error);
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
    
    const payload: any = {};
    if (target) {
      payload.target = target;
    }
    if (data) {
      payload.service_data = data;
    }
    
    const response = await client.post(url, payload);
    return response.data;
  } catch (error: any) {
    console.error('Error calling Home Assistant service:', error);
    const message = error.response?.data?.message || error.message || 'Failed to call service';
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

