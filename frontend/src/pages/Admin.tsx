// Admin page showing all entities without filtering

import { useState, useMemo } from 'react';
import { useEntities } from '../hooks/useEntities';
import { usePins } from '../hooks/usePins';
import { EntityCard } from '../components/EntityCard';
import { PinButton } from '../components/PinButton';
import type { Entity } from '../types';

// Hardcoded grouping rules for specific device patterns
function getHardcodedDeviceName(friendlyName: string): string | null {
  const lower = friendlyName.toLowerCase();
  
  // Back door vs Back Fence
  if (lower.startsWith('back door')) return 'Back door';
  if (lower.startsWith('back fence')) return 'Back Fence';
  
  // Basement splits
  if (lower.startsWith('basement glass')) return 'Basement Glass';
  if (lower.startsWith('basement entry')) return 'Basement Entry';
  if (lower.startsWith('basement')) return 'Basement';
  
  // David's splits
  if (lower.includes("david's echo buds (2nd generation)") && !lower.includes("david's 2nd echo buds")) {
    return "David's Echo Buds (2nd Generation)";
  }
  if (lower.includes("david's 2nd echo buds (2nd generation)")) {
    return "David's 2nd Echo Buds (2nd Generation)";
  }
  if (lower.includes("david's sonos roam 2")) {
    return "David's Sonos Roam 2";
  }
  
  // Ethan's splits
  if (lower.startsWith("ethan's office")) return "Ethan's office";
  if (lower.startsWith("ethan's tablet")) return "Ethan's Tablet";
  
  // Front splits - check more specific patterns first
  if (lower.includes('front gate lock') || lower.includes('front gate keypad')) {
    return 'Front gate Lock';
  }
  if (lower.startsWith('front gate')) return 'Front Gate';
  if (lower.startsWith('front door')) return 'Front Door';
  if (lower.startsWith('frontyard')) return 'Frontyard';
  
  // Master splits
  if (lower.startsWith('master keychain')) return 'Master Keychain';
  if (lower.startsWith('master bedroom')) return 'Master bedroom';
  if (lower.startsWith('master bathroom')) return 'Master bathroom';
  
  // Mom splits
  if (lower.includes("mom's alexa") || lower.includes("mom s alexa")) {
    return "Mom's Alexa";
  }
  if (lower.startsWith('mom')) return 'Mom';
  
  // Douglas' office
  if (lower.startsWith("douglas' office") || lower.startsWith("douglas's office")) {
    return "Douglas' office";
  }
  
  // Douglas's Echo Buds splits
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

// Find the longest common prefix among a set of friendly names
function findLongestCommonPrefix(friendlyNames: string[]): string {
  if (friendlyNames.length === 0) return '';
  if (friendlyNames.length === 1) return friendlyNames[0];
  
  // Check if all names match a hardcoded pattern
  const hardcodedNames = friendlyNames.map(name => getHardcodedDeviceName(name)).filter((n): n is string => n !== null);
  if (hardcodedNames.length > 0) {
    // If all entities have the same hardcoded name, use it
    const uniqueHardcoded = [...new Set(hardcodedNames)];
    if (uniqueHardcoded.length === 1) {
      return uniqueHardcoded[0];
    }
    // If they have different hardcoded names, group by the hardcoded name
    // This will be handled in the grouping function
  }
  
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
  
  // Check for hardcoded grouping first
  const hardcodedDeviceName = getHardcodedDeviceName(friendlyName);
  if (hardcodedDeviceName) {
    // Find all entities that match this hardcoded pattern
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
  
  // Try progressively shorter prefixes to find the best grouping
  // Start with the full name and work backwards
  for (let prefixLength = friendlyWords.length; prefixLength >= 1; prefixLength--) {
    const candidatePrefix = friendlyWords.slice(0, prefixLength).join(' ');
    const lowerCandidate = candidatePrefix.toLowerCase();
    
    // Find all entities that start with this prefix
    const matches = allEntities.filter(e => {
      const otherFriendlyName = e.attributes?.friendly_name;
      if (!otherFriendlyName || typeof otherFriendlyName !== 'string') return false;
      
      // Skip if the other entity has a different hardcoded grouping
      const otherHardcoded = getHardcodedDeviceName(otherFriendlyName);
      if (hardcodedDeviceName && otherHardcoded && hardcodedDeviceName !== otherHardcoded) {
        return false;
      }
      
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
    // Check for hardcoded grouping first
    const hardcodedDeviceName = getHardcodedDeviceName(friendlyName);
    if (hardcodedDeviceName) {
      return hardcodedDeviceName;
    }
    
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
  const [showHiddenEntities, setShowHiddenEntities] = useState<boolean>(false);
  const [showHiddenDevices, setShowHiddenDevices] = useState<boolean>(false);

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

  const handleUnpinAll = async () => {
    if (window.confirm('Are you sure you want to unpin all entities?')) {
      for (const entityId of pins.pinned) {
        await unpin(entityId);
      }
    }
  };

  const handlePinDevice = async (deviceEntities: Entity[]) => {
    for (const entity of deviceEntities) {
      if (!pins.pinned.includes(entity.entity_id)) {
        await pin(entity.entity_id);
      }
    }
  };

  const handleUnpinDevice = async (deviceEntities: Entity[]) => {
    for (const entity of deviceEntities) {
      if (pins.pinned.includes(entity.entity_id)) {
        await unpin(entity.entity_id);
      }
    }
  };

  const handleHideDevice = async (deviceEntities: Entity[]) => {
    for (const entity of deviceEntities) {
      if (!pins.hidden.includes(entity.entity_id)) {
        await hide(entity.entity_id);
      }
    }
  };

  const handleUnhideDevice = async (deviceEntities: Entity[]) => {
    for (const entity of deviceEntities) {
      if (pins.hidden.includes(entity.entity_id)) {
        await unhide(entity.entity_id);
      }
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
          // Filter out hidden entities unless showHiddenEntities is true
          if (!showHiddenEntities && pins.hidden.includes(entity.entity_id)) {
            return false;
          }
          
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
    
    // Filter devices based on showHiddenDevices
    if (!showHiddenDevices) {
      // Remove devices where all entities are hidden (unless showHiddenEntities is true)
      Object.keys(filtered).forEach(deviceKey => {
        const allHidden = filtered[deviceKey].entities.every(e => pins.hidden.includes(e.entity_id));
        if (allHidden && filtered[deviceKey].entities.length > 0 && !showHiddenEntities) {
          delete filtered[deviceKey];
        }
      });
    } else {
      // Only show devices that have at least one hidden entity
      Object.keys(filtered).forEach(deviceKey => {
        const hasHidden = filtered[deviceKey].entities.some(e => pins.hidden.includes(e.entity_id));
        if (!hasHidden) {
          delete filtered[deviceKey];
        }
      });
    }
    
    // Remove devices with no visible entities
    Object.keys(filtered).forEach(deviceKey => {
      if (filtered[deviceKey].entities.length === 0) {
        delete filtered[deviceKey];
      }
    });
    
    return filtered;
  }, [entitiesByDevice, selectedDevices, selectedDomains, searchQuery, pins.hidden, showHiddenEntities, showHiddenDevices]);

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

          {/* Show Hidden Toggles */}
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showHiddenEntities}
                onChange={(e) => setShowHiddenEntities(e.target.checked)}
                className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-300">Show hidden entities</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showHiddenDevices}
                onChange={(e) => setShowHiddenDevices(e.target.checked)}
                className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-300">Show only devices with hidden entities</span>
            </label>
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

        {/* Unpin All Button */}
        {pins.pinned.length > 0 && (
          <div className="mb-6">
            <button
              onClick={handleUnpinAll}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors"
            >
              Unpin All ({pins.pinned.length})
            </button>
          </div>
        )}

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
                const devicePinnedCount = deviceData.entities.filter(e => pins.pinned.includes(e.entity_id)).length;
                const deviceHiddenCount = deviceData.entities.filter(e => pins.hidden.includes(e.entity_id)).length;
                const allPinned = devicePinnedCount === deviceData.entities.length;
                const nonePinned = devicePinnedCount === 0;
                const allHidden = deviceHiddenCount === deviceData.entities.length;
                const noneHidden = deviceHiddenCount === 0;
                
                return (
                  <div key={deviceKey} className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-semibold text-gray-300">
                        {deviceData.deviceName} ({deviceData.entities.length})
                        {deviceHiddenCount > 0 && (
                          <span className="text-sm text-gray-500 ml-2">({deviceHiddenCount} hidden)</span>
                        )}
                      </h3>
                      <div className="flex gap-2 flex-wrap">
                        <button
                          onClick={() => handlePinDevice(deviceData.entities)}
                          disabled={allPinned}
                          className={`px-3 py-1 text-sm font-medium rounded transition-colors ${
                            allPinned
                              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                          title={allPinned ? 'All entities in this device are already pinned' : 'Pin all entities in this device'}
                        >
                          {allPinned ? 'All Pinned' : `Pin Device (${devicePinnedCount}/${deviceData.entities.length})`}
                        </button>
                        <button
                          onClick={() => handleUnpinDevice(deviceData.entities)}
                          disabled={nonePinned}
                          className={`px-3 py-1 text-sm font-medium rounded transition-colors ${
                            nonePinned
                              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                              : 'bg-red-600 hover:bg-red-700 text-white'
                          }`}
                          title={nonePinned ? 'No entities in this device are pinned' : 'Unpin all entities in this device'}
                        >
                          {nonePinned ? 'None Pinned' : `Unpin Device (${devicePinnedCount})`}
                        </button>
                        <button
                          onClick={() => handleHideDevice(deviceData.entities)}
                          disabled={allHidden}
                          className={`px-3 py-1 text-sm font-medium rounded transition-colors ${
                            allHidden
                              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                              : 'bg-orange-600 hover:bg-orange-700 text-white'
                          }`}
                          title={allHidden ? 'All entities in this device are already hidden' : 'Hide all entities in this device'}
                        >
                          {allHidden ? 'All Hidden' : `Hide Device (${deviceHiddenCount}/${deviceData.entities.length})`}
                        </button>
                        <button
                          onClick={() => handleUnhideDevice(deviceData.entities)}
                          disabled={noneHidden}
                          className={`px-3 py-1 text-sm font-medium rounded transition-colors ${
                            noneHidden
                              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                              : 'bg-green-600 hover:bg-green-700 text-white'
                          }`}
                          title={noneHidden ? 'No entities in this device are hidden' : 'Unhide all entities in this device'}
                        >
                          {noneHidden ? 'None Hidden' : `Unhide Device (${deviceHiddenCount})`}
                        </button>
                      </div>
                    </div>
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

