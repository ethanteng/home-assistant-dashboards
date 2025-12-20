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
function findRelatedEntities(entity: Entity, allEntities: Entity[]): Entity[] {
  const friendlyName = entity.attributes?.friendly_name;
  if (!friendlyName || typeof friendlyName !== 'string') {
    return [entity];
  }
  
  const friendlyWords = friendlyName.split(/\s+/);
  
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
    
    // If we found multiple matches (including self), use this prefix
    if (matches.length > 1) {
      return matches;
    }
  }
  
  // No related entities found, return just this one
  return [entity];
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
  const [selectedDomain, setSelectedDomain] = useState<string | null>(null);
  const [groupBy, setGroupBy] = useState<'domain' | 'device'>('domain');

  // Group entities by intelligent name parsing
  const entitiesByDevice = useMemo(() => {
    return groupEntitiesByName(entities);
  }, [entities]);

  // Calculate statistics
  const stats = useMemo(() => {
    const domainCounts: Record<string, number> = {};
    entities.forEach(entity => {
      domainCounts[entity.domain] = (domainCounts[entity.domain] || 0) + 1;
    });
    return {
      total: entities.length,
      domains: Object.keys(domainCounts).length,
      domainCounts,
    };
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

  const visibleEntities = useMemo(() => {
    let filtered = entities.filter(e => !pins.hidden.includes(e.entity_id));
    
    // Filter by selected domain if one is selected
    if (selectedDomain) {
      filtered = filtered.filter(e => e.domain === selectedDomain);
    }
    
    return filtered;
  }, [entities, pins.hidden, selectedDomain]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-6">Admin - All Entities</h1>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Total Entities</div>
            <div className="text-2xl font-bold text-gray-100">{stats.total}</div>
          </div>
          
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Domains</div>
            <div className="text-2xl font-bold text-gray-100">{stats.domains}</div>
          </div>
          
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Visible Entities</div>
            <div className="text-2xl font-bold text-gray-100">{visibleEntities.length}</div>
          </div>
        </div>

        {/* Domain Breakdown */}
        {Object.keys(stats.domainCounts).length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-bold">Entities by Domain</h2>
              {selectedDomain && (
                <button
                  onClick={() => setSelectedDomain(null)}
                  className="text-sm text-blue-400 hover:text-blue-300"
                >
                  Clear filter
                </button>
              )}
            </div>
            <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {Object.entries(stats.domainCounts)
                  .sort((a, b) => b[1] - a[1])
                  .map(([domain, count]) => {
                    const isSelected = selectedDomain === domain;
                    return (
                      <button
                        key={domain}
                        onClick={() => setSelectedDomain(isSelected ? null : domain)}
                        className={`text-center p-2 rounded transition-colors ${
                          isSelected
                            ? 'bg-blue-600 hover:bg-blue-700'
                            : 'hover:bg-gray-700'
                        }`}
                        title={domain}
                      >
                        <div className={`text-lg font-semibold ${isSelected ? 'text-white' : 'text-gray-100'}`}>
                          {count}
                        </div>
                        <div className={`text-xs truncate ${isSelected ? 'text-white' : 'text-gray-400'}`}>
                          {domain}
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {/* Group Toggle */}
        <div className="mb-6">
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-400">Group by:</span>
            <div className="flex gap-2">
              <button
                onClick={() => setGroupBy('domain')}
                className={`px-4 py-2 rounded transition-colors ${
                  groupBy === 'domain'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                Domain
              </button>
              <button
                onClick={() => setGroupBy('device')}
                className={`px-4 py-2 rounded transition-colors ${
                  groupBy === 'device'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                Device
              </button>
            </div>
          </div>
        </div>

        {/* Grouped Entities */}
        {groupBy === 'domain' ? (
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-4">
              {selectedDomain ? `Entities: ${selectedDomain}` : 'All Entities'}
            </h2>
            {visibleEntities.length === 0 ? (
              <div className="bg-gray-800 rounded-lg p-8 border border-gray-700 text-center text-gray-400">
                No entities found
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleEntities.map(entity => (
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
            )}
          </div>
        ) : (
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Entities by Device</h2>
            {Object.keys(entitiesByDevice).length === 0 ? (
              <div className="bg-gray-800 rounded-lg p-8 border border-gray-700 text-center text-gray-400">
                No entities found
              </div>
            ) : (
              Object.entries(entitiesByDevice)
                .sort((a, b) => {
                  // Sort by device name alphabetically
                  return a[1].deviceName.localeCompare(b[1].deviceName);
                })
                .map(([deviceKey, deviceData]) => {
                  const visibleDeviceEntities = deviceData.entities.filter(
                    e => !pins.hidden.includes(e.entity_id)
                  );
                  if (visibleDeviceEntities.length === 0) return null;

                  return (
                    <div key={deviceKey} className="mb-6">
                      <h3 className="text-lg font-semibold mb-3 text-gray-300">
                        {deviceData.deviceName} ({visibleDeviceEntities.length})
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {visibleDeviceEntities.map(entity => (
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
        )}
      </div>
    </div>
  );
}

