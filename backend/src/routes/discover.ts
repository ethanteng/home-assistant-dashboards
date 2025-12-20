// Entity and service discovery routes

import { Router } from 'express';
import { getStates, getServices, getDevices, normalizeEntity, getEntityState } from '../services/haClient';
import { NormalizedEntity } from '../types';

const router = Router();

const DEFAULT_DOMAINS = ['alarm_control_panel', 'binary_sensor', 'camera'];
const BINARY_SENSOR_KEYWORDS = ['motion', 'pir', 'door', 'contact', 'entry', 'window', 'open'];

function matchesKeywords(text: string, keywords: string[]): boolean {
  const lowerText = text.toLowerCase();
  return keywords.some(keyword => lowerText.includes(keyword.toLowerCase()));
}

function filterEntities(
  entities: NormalizedEntity[],
  domains: string[],
  searchQuery?: string,
  includeAll: boolean = false
): NormalizedEntity[] {
  let filtered = entities;
  
  // Filter by domain
  if (!includeAll) {
    filtered = filtered.filter(entity => domains.includes(entity.domain));
    
    // Additional filtering for binary_sensor
    if (domains.includes('binary_sensor')) {
      filtered = filtered.filter(entity => {
        if (entity.domain !== 'binary_sensor') return true;
        return matchesKeywords(entity.entity_id, BINARY_SENSOR_KEYWORDS) ||
               matchesKeywords(entity.name, BINARY_SENSOR_KEYWORDS);
      });
    }
  }
  
  // Search filter
  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    filtered = filtered.filter(entity =>
      entity.entity_id.toLowerCase().includes(query) ||
      entity.name.toLowerCase().includes(query)
    );
  }
  
  return filtered;
}

router.get('/entities', async (req, res) => {
  try {
    const domainsParam = req.query.domains as string;
    const searchQuery = req.query.q as string | undefined;
    const includeAll = req.query.include_all === 'true';
    
    const domains = domainsParam
      ? domainsParam.split(',').map(d => d.trim())
      : DEFAULT_DOMAINS;
    
    const haEntities = await getStates();
    const normalized = haEntities.map(normalizeEntity);
    const filtered = filterEntities(normalized, domains, searchQuery, includeAll);
    
    res.json(filtered);
  } catch (error: any) {
    console.error('Error discovering entities:', error);
    res.status(500).json({ error: error.message || 'Failed to discover entities' });
  }
});

router.get('/services', async (req, res) => {
  try {
    const domainFilter = req.query.domain as string | undefined;
    const services = await getServices();
    
    if (domainFilter) {
      const filtered: Record<string, any> = {};
      if (services[domainFilter]) {
        filtered[domainFilter] = services[domainFilter];
      }
      res.json(filtered);
    } else {
      res.json(services);
    }
  } catch (error: any) {
    console.error('Error discovering services:', error);
    res.status(500).json({ error: error.message || 'Failed to discover services' });
  }
});

router.get('/devices', async (req, res) => {
  try {
    const devices = await getDevices();
    res.json(devices);
  } catch (error: any) {
    console.error('Error discovering devices:', error);
    res.status(500).json({ error: error.message || 'Failed to discover devices' });
  }
});

router.get('/entities/:entityId', async (req, res) => {
  try {
    const { entityId } = req.params;
    const entityState = await getEntityState(entityId);
    res.json(entityState);
  } catch (error: any) {
    console.error(`Error fetching entity state for ${req.params.entityId}:`, error);
    res.status(500).json({ error: error.message || 'Failed to fetch entity state' });
  }
});

export default router;

