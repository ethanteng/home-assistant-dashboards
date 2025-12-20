// Overview page with pinned devices grouped by device

import { useMemo } from 'react';
import { useEntities } from '../hooks/useEntities';
import { usePins } from '../hooks/usePins';
import { EntityCard } from '../components/EntityCard';
import { EntityActions } from '../components/EntityActions';
import type { Entity } from '../types';

// Import device grouping functions from Admin page
// Find the longest common prefix among a set of friendly names
function findLongestCommonPrefix(friendlyNames: string[]): string {
  if (friendlyNames.length === 0) return '';
  if (friendlyNames.length === 1) return friendlyNames[0];
  
  // Check if all names match a hardcoded pattern
  const hardcodedNames = friendlyNames.map(name => getHardcodedDeviceName(name)).filter((n): n is string => n !== null);
  if (hardcodedNames.length > 0) {
    const uniqueHardcoded = [...new Set(hardcodedNames)];
    if (uniqueHardcoded.length === 1) {
      return uniqueHardcoded[0];
    }
  }
  
  const sorted = [...friendlyNames].sort((a, b) => a.length - b.length);
  const shortest = sorted[0];
  const shortestWords = shortest.split(/\s+/);
  
  for (let prefixLength = shortestWords.length; prefixLength > 0; prefixLength--) {
    const candidatePrefix = shortestWords.slice(0, prefixLength).join(' ');
    const lowerCandidate = candidatePrefix.toLowerCase();
    
    const allMatch = friendlyNames.every(name => 
      name.toLowerCase().startsWith(lowerCandidate)
    );
    
    if (allMatch) {
      return candidatePrefix;
    }
  }
  
  return shortest;
}

// Hardcoded grouping rules (same as Admin page)
function getHardcodedDeviceName(friendlyName: string): string | null {
  const lower = friendlyName.toLowerCase();
  
  if (lower.startsWith('back door')) return 'Back door';
  if (lower.startsWith('back fence')) return 'Back Fence';
  if (lower.startsWith('basement glass')) return 'Basement Glass';
  if (lower.startsWith('basement entry')) return 'Basement Entry';
  if (lower.startsWith('basement')) return 'Basement';
  if (lower.includes("david's echo buds (2nd generation)") && !lower.includes("david's 2nd echo buds")) {
    return "David's Echo Buds (2nd Generation)";
  }
  if (lower.includes("david's 2nd echo buds (2nd generation)")) {
    return "David's 2nd Echo Buds (2nd Generation)";
  }
  if (lower.includes("david's sonos roam 2")) {
    return "David's Sonos Roam 2";
  }
  if (lower.startsWith("ethan's office")) return "Ethan's office";
  if (lower.startsWith("ethan's tablet")) return "Ethan's Tablet";
  if (lower.includes('front gate lock') || lower.includes('front gate keypad')) {
    return 'Front gate Lock';
  }
  if (lower.startsWith('front gate')) return 'Front Gate';
  if (lower.startsWith('front door')) return 'Front Door';
  if (lower.startsWith('frontyard')) return 'Frontyard';
  if (lower.startsWith('master keychain')) return 'Master Keychain';
  if (lower.startsWith('master bedroom')) return 'Master bedroom';
  if (lower.startsWith('master bathroom')) return 'Master bathroom';
  if (lower.includes("mom's alexa") || lower.includes("mom s alexa")) {
    return "Mom's Alexa";
  }
  if (lower.startsWith('mom')) return 'Mom';
  if (lower.startsWith("douglas' office") || lower.startsWith("douglas's office")) {
    return "Douglas' office";
  }
  if (lower.includes("douglas's echo buds v2") && !lower.includes("douglas's 2nd") && !lower.includes("douglas's 3rd")) {
    return "Douglas's Echo Buds v2";
  }
  if (lower.includes("douglas's 2nd echo buds (2nd generation)")) {
    return "Douglas's 2nd Echo Buds (2nd Generation)";
  }
  if (lower.includes("douglas's 3rd echo buds (2nd generation)")) {
    return "Douglas's 3rd Echo Buds (2nd Generation)";
  }
  
  return null;
}

function findRelatedEntities(entity: Entity, allEntities: Entity[]): Entity[] {
  const friendlyName = entity.attributes?.friendly_name;
  if (!friendlyName || typeof friendlyName !== 'string') {
    return [entity];
  }
  
  const hardcodedDeviceName = getHardcodedDeviceName(friendlyName);
  if (hardcodedDeviceName) {
    const matches = allEntities.filter(e => {
      const otherFriendlyName = e.attributes?.friendly_name;
      if (!otherFriendlyName || typeof otherFriendlyName !== 'string') return false;
      const otherHardcoded = getHardcodedDeviceName(otherFriendlyName);
      return otherHardcoded === hardcodedDeviceName;
    });
    
    if (matches.length > 0) {
      return matches;
    }
  }
  
  const friendlyWords = friendlyName.split(/\s+/);
  let bestMatches: Entity[] = [entity];
  let bestMatchCount = 1;
  
  for (let prefixLength = friendlyWords.length; prefixLength >= 1; prefixLength--) {
    const candidatePrefix = friendlyWords.slice(0, prefixLength).join(' ');
    const lowerCandidate = candidatePrefix.toLowerCase();
    
    const matches = allEntities.filter(e => {
      const otherFriendlyName = e.attributes?.friendly_name;
      if (!otherFriendlyName || typeof otherFriendlyName !== 'string') return false;
      
      const otherHardcoded = getHardcodedDeviceName(otherFriendlyName);
      if (hardcodedDeviceName && otherHardcoded && hardcodedDeviceName !== otherHardcoded) {
        return false;
      }
      
      return otherFriendlyName.toLowerCase().startsWith(lowerCandidate);
    });
    
    if (matches.length > bestMatchCount) {
      bestMatches = matches;
      bestMatchCount = matches.length;
    }
  }
  
  return bestMatches;
}

function extractDevicePrefix(entity: Entity, allEntities: Entity[]): string {
  const friendlyName = entity.attributes?.friendly_name;
  if (friendlyName && typeof friendlyName === 'string') {
    const hardcodedDeviceName = getHardcodedDeviceName(friendlyName);
    if (hardcodedDeviceName) {
      return hardcodedDeviceName;
    }
    
    const relatedEntities = findRelatedEntities(entity, allEntities);
    
    if (relatedEntities.length > 1) {
      const relatedFriendlyNames = relatedEntities
        .map(e => e.attributes?.friendly_name)
        .filter((name): name is string => typeof name === 'string');
      
      const commonPrefix = findLongestCommonPrefix(relatedFriendlyNames);
      if (commonPrefix && commonPrefix.length > 0) {
        return commonPrefix;
      }
    }
    
    return friendlyName;
  }
  
  const name = entity.name;
  const nameWords = name.split(/\s+/);
  
  if (nameWords.length >= 2) {
    return nameWords.slice(0, 2).join(' ');
  }
  
  const entityId = entity.entity_id;
  const parts = entityId.split('.');
  if (parts.length > 1) {
    const idPart = parts[1];
    const idWords = idPart.split('_');
    
    if (idWords.length >= 2) {
      return idWords.slice(0, 2).map(word => 
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      ).join(' ');
    }
    
    return idPart.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
  }
  
  return name;
}

function groupEntitiesByName(entities: Entity[]): Record<string, { entities: Entity[]; deviceName: string }> {
  const grouped: Record<string, { entities: Entity[]; deviceName: string }> = {};
  const processed = new Set<string>();
  
  entities.forEach(entity => {
    if (processed.has(entity.entity_id)) {
      return;
    }
    
    const relatedEntities = findRelatedEntities(entity, entities);
    const relatedFriendlyNames = relatedEntities
      .map(e => e.attributes?.friendly_name)
      .filter((name): name is string => typeof name === 'string');
    
    let deviceName: string;
    if (relatedFriendlyNames.length > 0) {
      deviceName = findLongestCommonPrefix(relatedFriendlyNames);
    } else {
      deviceName = extractDevicePrefix(entity, entities);
    }
    
    const deviceKey = deviceName.toLowerCase().replace(/\s+/g, '_');
    
    if (!grouped[deviceKey]) {
      grouped[deviceKey] = { entities: [], deviceName };
    }
    
    relatedEntities.forEach(relatedEntity => {
      if (!processed.has(relatedEntity.entity_id)) {
        grouped[deviceKey].entities.push(relatedEntity);
        processed.add(relatedEntity.entity_id);
      }
    });
  });
  
  return grouped;
}

export function Overview() {
  const { entities } = useEntities(undefined, true); // includeAll=true to get all entities for grouping
  const { pins } = usePins();

  // Get all pinned entities
  const pinnedEntities = useMemo(() => {
    return entities.filter(e => pins.pinned.includes(e.entity_id));
  }, [entities, pins.pinned]);

  // Group all entities by device (needed to determine device groupings)
  const entitiesByDevice = useMemo(() => {
    return groupEntitiesByName(entities);
  }, [entities]);

  // Group pinned entities by their device
  const pinnedEntitiesByDevice = useMemo(() => {
    const grouped: Record<string, { entities: Entity[]; deviceName: string }> = {};
    
    pinnedEntities.forEach(entity => {
      // Find which device this entity belongs to
      let deviceKey: string | null = null;
      let deviceName: string | null = null;
      
      for (const [key, deviceData] of Object.entries(entitiesByDevice)) {
        if (deviceData.entities.some(e => e.entity_id === entity.entity_id)) {
          deviceKey = key;
          deviceName = deviceData.deviceName;
          break;
        }
      }
      
      // If device not found, create a single-entity device
      if (!deviceKey) {
        const friendlyName = entity.attributes?.friendly_name;
        if (friendlyName && typeof friendlyName === 'string') {
          const hardcoded = getHardcodedDeviceName(friendlyName);
          if (hardcoded) {
            deviceName = hardcoded;
          } else {
            deviceName = extractDevicePrefix(entity, entities);
          }
        } else {
          deviceName = entity.name;
        }
        deviceKey = deviceName.toLowerCase().replace(/\s+/g, '_');
      }
      
      if (!grouped[deviceKey]) {
        grouped[deviceKey] = { entities: [], deviceName: deviceName! };
      }
      
      grouped[deviceKey].entities.push(entity);
    });
    
    return grouped;
  }, [pinnedEntities, entitiesByDevice, entities]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-6">Bella Vista Dashboard</h1>

        {/* Pinned Devices */}
        <div>
          <h2 className="text-2xl font-bold mb-4">Pinned Devices</h2>
          {Object.keys(pinnedEntitiesByDevice).length === 0 ? (
            <div className="bg-gray-800 rounded-lg p-8 border border-gray-700 text-center text-gray-400">
              No pinned devices. Pin devices from the Admin page to see them here.
            </div>
          ) : (
            Object.entries(pinnedEntitiesByDevice)
              .sort((a, b) => {
                return a[1].deviceName.localeCompare(b[1].deviceName);
              })
              .map(([deviceKey, deviceData]) => {
                // Get all entities in this device (pinned and unpinned) for context
                const allDeviceEntities = entitiesByDevice[deviceKey]?.entities || deviceData.entities;
                const totalCount = allDeviceEntities.length;
                const pinnedCount = deviceData.entities.length;
                
                return (
                  <div key={deviceKey} className="mb-6">
                    <h3 className="text-lg font-semibold mb-3 text-gray-300">
                      {deviceData.deviceName} ({pinnedCount}/{totalCount} pinned)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {deviceData.entities.map(entity => (
                        <div key={entity.entity_id} className="space-y-2">
                          <EntityCard entity={entity} compact />
                          <EntityActions entity={entity} />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
          )}
        </div>
      </div>
    </div>
  );
}

