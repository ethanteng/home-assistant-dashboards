// Admin page showing all entities without filtering

import { useState, useMemo } from 'react';
import { useEntities } from '../hooks/useEntities';
import { usePins } from '../hooks/usePins';
import { EntityCard } from '../components/EntityCard';
import { PinButton } from '../components/PinButton';
import type { Entity } from '../types';

// Find the longest common prefix among a set of friendly names
function findLongestCommonPrefix(friendlyNames: string[]): string {
  if (friendlyNames.length === 0) return '';
  if (friendlyNames.length === 1) return friendlyNames[0];
  
  // Find the shortest name to use as base
  const sorted = [...friendlyNames].sort((a, b) => a.length - b.length);
  const shortest = sorted[0];
  const shortestWords = shortest.split(/\s+/);
  
  // Try to find the longest common prefix (working backwards from full name)
  for (let prefixLength = shortestWords.length; prefixLength > 0; prefixLength--) {
    const candidatePrefix = shortestWords.slice(0, prefixLength).join(' ');
    const lowerCandidate = candidatePrefix.toLowerCase();
    
    // Check if all names start with this prefix
    const allMatch = friendlyNames.every(name => 
      name.toLowerCase().startsWith(lowerCandidate)
    );
    
    if (allMatch) {
      return candidatePrefix;
    }
  }
  
  return shortest;
}

// Find all entities that share a common prefix with the given entity
// This function finds the prefix that matches the MOST entities (preferring shorter prefixes when tied)
function findRelatedEntities(entity: Entity, allEntities: Entity[]): Entity[] {
  const friendlyName = entity.attributes?.friendly_name;
  if (!friendlyName || typeof friendlyName !== 'string') {
    return [entity];
  }
  
  const friendlyWords = friendlyName.split(/\s+/);
  let bestMatches: Entity[] = [entity];
  let bestMatchCount = 1;
  
  // Try progressively shorter prefixes to find the best grouping
  // Start with the full name and work backwards
  for (let prefixLength = friendlyWords.length; prefixLength >= 1; prefixLength--) {
    const candidatePrefix = friendlyWords.slice(0, prefixLength).join(' ');
    const lowerCandidate = candidatePrefix.toLowerCase();
    
    // Find all entities that start with this prefix
    const matches = allEntities.filter(e => {
      const otherFriendlyName = e.attributes?.friendly_name;
      if (!otherFriendlyName || typeof otherFriendlyName !== 'string') return false;
      return otherFriendlyName.toLowerCase().startsWith(lowerCandidate);
    });
    
    // If this prefix matches more entities than our current best, use it
    // This ensures "Back door Entry" and "Back door Motion" group under "Back door"
    if (matches.length > bestMatchCount) {
      bestMatches = matches;
      bestMatchCount = matches.length;
    }
  }
  
  return bestMatches;
}

// Extract device name from friendly_name attribute, falling back to entity parsing
function extractDevicePrefix(entity: Entity, allEntities: Entity[]): string {
  // Priority 1: Use friendly_name attribute if available
  const friendlyName = entity.attributes?.friendly_name;
  if (friendlyName && typeof friendlyName === 'string') {
    // Find all related entities that share a common prefix
    const relatedEntities = findRelatedEntities(entity, allEntities);
    
    if (relatedEntities.length > 1) {
      // Find the longest common prefix among related entities
      const relatedFriendlyNames = relatedEntities
        .map(e => e.attributes?.friendly_name)
        .filter((name): name is string => typeof name === 'string');
      
      const commonPrefix = findLongestCommonPrefix(relatedFriendlyNames);
      if (commonPrefix && commonPrefix.length > 0) {
        return commonPrefix;
      }
    }
    
    // Fallback: use the friendly_name as-is if no related entities found
    return friendlyName;
  }
  
  // Priority 2: Fall back to entity name (which might be derived from friendly_name)
  const name = entity.name;
  const nameWords = name.split(/\s+/);
  
  // Use first two words if available
  if (nameWords.length >= 2) {
    return nameWords.slice(0, 2).join(' ');
  }
  
  // Priority 3: Fall back to entity_id parsing
  const entityId = entity.entity_id;
  const parts = entityId.split('.');
  if (parts.length > 1) {
    const idPart = parts[1];
    const idWords = idPart.split('_');
    
    // Use first two words from entity_id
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

// Group entities by intelligent name parsing
function groupEntitiesByName(entities: Entity[]): Record<string, { entities: Entity[]; deviceName: string }> {
  const grouped: Record<string, { entities: Entity[]; deviceName: string }> = {};
  const processed = new Set<string>();
  
  entities.forEach(entity => {
    // Skip if already processed (grouped with another entity)
    if (processed.has(entity.entity_id)) {
      return;
    }
    
    // Find all related entities and their common prefix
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
    
    // Normalize device name for grouping (lowercase, no spaces)
    const deviceKey = deviceName.toLowerCase().replace(/\s+/g, '_');
    
    if (!grouped[deviceKey]) {
      grouped[deviceKey] = { entities: [], deviceName };
    }
    
    // Add all related entities to this group
    relatedEntities.forEach(relatedEntity => {
      if (!processed.has(relatedEntity.entity_id)) {
        grouped[deviceKey].entities.push(relatedEntity);
        processed.add(relatedEntity.entity_id);
      }
    });
  });
  
  return grouped;
}

export function Admin() {
  const { entities } = useEntities(undefined, true); // includeAll=true
  const { pins, pin, unpin, hide, unhide } = usePins();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDevices, setSelectedDevices] = useState<string[]>([]);
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);

  // Group entities by intelligent name parsing
  const entitiesByDevice = useMemo(() => {
    return groupEntitiesByName(entities);
  }, [entities]);

  // Get unique devices and domains for filters
  const availableDevices = useMemo(() => {
    return Object.keys(entitiesByDevice).sort();
  }, [entitiesByDevice]);

  const availableDomains = useMemo(() => {
    const domains = new Set<string>();
    entities.forEach(entity => {
      domains.add(entity.domain);
    });
    return Array.from(domains).sort();
  }, [entities]);

  const handlePin = async (entityId: string) => {
    if (pins.pinned.includes(entityId)) {
      await unpin(entityId);
    } else {
      await pin(entityId);
    }
  };

  const handleHide = async (entityId: string) => {
    if (pins.hidden.includes(entityId)) {
      await unhide(entityId);
    } else {
      await hide(entityId);
    }
  };

  // Filter entities by device, domain, and search query
  const filteredEntitiesByDevice = useMemo(() => {
    let filtered = { ...entitiesByDevice };
    
    // Filter by selected devices
    if (selectedDevices.length > 0) {
      const deviceKeys = selectedDevices.map(deviceName => 
        deviceName.toLowerCase().replace(/\s+/g, '_')
      );
      const filteredDevices: typeof filtered = {};
      deviceKeys.forEach(deviceKey => {
        if (filtered[deviceKey]) {
          filteredDevices[deviceKey] = filtered[deviceKey];
        }
      });
      filtered = filteredDevices;
    }
    
    // Filter by selected domains and search query
    Object.keys(filtered).forEach(deviceKey => {
      filtered[deviceKey] = {
        ...filtered[deviceKey],
        entities: filtered[deviceKey].entities.filter(entity => {
          // Filter out hidden entities
          if (pins.hidden.includes(entity.entity_id)) return false;
          
          // Filter by domain
          if (selectedDomains.length > 0 && !selectedDomains.includes(entity.domain)) {
            return false;
          }
          
          // Filter by search query
          if (searchQuery) {
            const query = searchQuery.toLowerCase();
            const matchesName = entity.name.toLowerCase().includes(query);
            const matchesEntityId = entity.entity_id.toLowerCase().includes(query);
            const matchesDomain = entity.domain.toLowerCase().includes(query);
            const matchesDeviceName = filtered[deviceKey].deviceName.toLowerCase().includes(query);
            if (!matchesName && !matchesEntityId && !matchesDomain && !matchesDeviceName) {
              return false;
            }
          }
          
          return true;
        }),
      };
    });
    
    // Remove devices with no visible entities
    Object.keys(filtered).forEach(deviceKey => {
      if (filtered[deviceKey].entities.length === 0) {
        delete filtered[deviceKey];
      }
    });
    
    return filtered;
  }, [entitiesByDevice, selectedDevices, selectedDomains, searchQuery, pins.hidden]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-6">Admin - Devices</h1>

        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          {/* Search */}
          <div>
            <input
              type="text"
              placeholder="Search entities by name, entity_id, domain, or device..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Device Filter */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm text-gray-400">Filter by Device</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const allDeviceNames = availableDevices.map(deviceKey => 
                        entitiesByDevice[deviceKey].deviceName
                      );
                      setSelectedDevices(allDeviceNames);
                    }}
                    className="text-xs text-blue-400 hover:text-blue-300"
                  >
                    Select All
                  </button>
                  <button
                    onClick={() => setSelectedDevices([])}
                    className="text-xs text-blue-400 hover:text-blue-300"
                  >
                    Clear All
                  </button>
                </div>
              </div>
              <div className="bg-gray-800 border border-gray-700 rounded-lg max-h-48 overflow-y-auto">
                {availableDevices.map(deviceKey => {
                  const deviceData = entitiesByDevice[deviceKey];
                  const isSelected = selectedDevices.includes(deviceData.deviceName);
                  return (
                    <label
                      key={deviceKey}
                      className="flex items-center px-4 py-2 hover:bg-gray-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedDevices([...selectedDevices, deviceData.deviceName]);
                          } else {
                            setSelectedDevices(selectedDevices.filter(d => d !== deviceData.deviceName));
                          }
                        }}
                        className="mr-3 w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-100 flex-1">
                        {deviceData.deviceName} ({deviceData.entities.length})
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Domain Filter */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm text-gray-400">Filter by Domain</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedDomains([...availableDomains])}
                    className="text-xs text-blue-400 hover:text-blue-300"
                  >
                    Select All
                  </button>
                  <button
                    onClick={() => setSelectedDomains([])}
                    className="text-xs text-blue-400 hover:text-blue-300"
                  >
                    Clear All
                  </button>
                </div>
              </div>
              <div className="bg-gray-800 border border-gray-700 rounded-lg max-h-48 overflow-y-auto">
                {availableDomains.map(domain => {
                  const isSelected = selectedDomains.includes(domain);
                  return (
                    <label
                      key={domain}
                      className="flex items-center px-4 py-2 hover:bg-gray-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedDomains([...selectedDomains, domain]);
                          } else {
                            setSelectedDomains(selectedDomains.filter(d => d !== domain));
                          }
                        }}
                        className="mr-3 w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-100">{domain}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Clear Filters */}
          {(selectedDevices.length > 0 || selectedDomains.length > 0 || searchQuery) && (
            <div>
              <button
                onClick={() => {
                  setSelectedDevices([]);
                  setSelectedDomains([]);
                  setSearchQuery('');
                }}
                className="text-sm text-blue-400 hover:text-blue-300"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>

        {/* Devices */}
        <div className="mb-8">
          {Object.keys(filteredEntitiesByDevice).length === 0 ? (
            <div className="bg-gray-800 rounded-lg p-8 border border-gray-700 text-center text-gray-400">
              No devices found
            </div>
          ) : (
            Object.entries(filteredEntitiesByDevice)
              .sort((a, b) => {
                // Sort by device name alphabetically
                return a[1].deviceName.localeCompare(b[1].deviceName);
              })
              .map(([deviceKey, deviceData]) => {
                return (
                  <div key={deviceKey} className="mb-6">
                    <h3 className="text-lg font-semibold mb-3 text-gray-300">
                      {deviceData.deviceName} ({deviceData.entities.length})
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {deviceData.entities.map(entity => (
                        <div key={entity.entity_id} className="relative">
                          <EntityCard entity={entity} compact />
                          <div className="absolute top-1 right-1 z-10">
                            <PinButton
                              isPinned={pins.pinned.includes(entity.entity_id)}
                              isHidden={pins.hidden.includes(entity.entity_id)}
                              onPin={() => handlePin(entity.entity_id)}
                              onUnpin={() => handlePin(entity.entity_id)}
                              onHide={() => handleHide(entity.entity_id)}
                              onUnhide={() => handleHide(entity.entity_id)}
                              compact
                            />
                          </div>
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

