// Admin page showing all entities without filtering

import { useState, useMemo } from 'react';
import { useEntities } from '../hooks/useEntities';
import { usePins } from '../hooks/usePins';
import { EntityCard } from '../components/EntityCard';
import { PinButton } from '../components/PinButton';
import type { Entity } from '../types';

// Extract device prefix from friendly_name by finding common prefixes across entities
function findCommonPrefix(friendlyNames: string[]): string {
  if (friendlyNames.length === 0) return '';
  if (friendlyNames.length === 1) return friendlyNames[0];
  
  // Find the shortest name to use as base
  const sorted = [...friendlyNames].sort((a, b) => a.length - b.length);
  const shortest = sorted[0];
  const shortestWords = shortest.split(/\s+/);
  
  // Try to find the longest common prefix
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

// Extract device name from friendly_name attribute, falling back to entity parsing
function extractDevicePrefix(entity: Entity, allEntities: Entity[]): string {
  // Priority 1: Use friendly_name attribute if available
  const friendlyName = entity.attributes?.friendly_name;
  if (friendlyName && typeof friendlyName === 'string') {
    // Find all entities that share a prefix with this one
    const relatedEntities = allEntities.filter(e => {
      const otherFriendlyName = e.attributes?.friendly_name;
      if (!otherFriendlyName || typeof otherFriendlyName !== 'string') return false;
      
      const thisWords = friendlyName.toLowerCase().split(/\s+/);
      const otherWords = otherFriendlyName.toLowerCase().split(/\s+/);
      
      // Check if they share at least the first word
      if (thisWords.length > 0 && otherWords.length > 0) {
        return thisWords[0] === otherWords[0];
      }
      return false;
    });
    
    if (relatedEntities.length > 1) {
      // Find common prefix among related entities
      const relatedFriendlyNames = relatedEntities
        .map(e => e.attributes?.friendly_name)
        .filter((name): name is string => typeof name === 'string');
      
      const commonPrefix = findCommonPrefix(relatedFriendlyNames);
      if (commonPrefix) {
        return commonPrefix;
      }
    }
    
    // Fallback: strip common suffixes from this entity's friendly_name
    const friendlyWords = friendlyName.split(/\s+/);
    
    // Common suffixes/attributes to ignore when grouping
    const suffixes = [
      'motion', 'battery', 'light', 'sensor', 'switch', 'status', 'volume', 
      'counter', 'remaining', 'lifetime', 'detection', 'connectivity', 
      'activity', 'ding', 'last', 'next', 'automatic', 'backup', 'manager', 
      'scheduled', 'successful', 'attempted', 'siren', 'rain', 'safety',
      'page', 'drum', 'duplex', 'unit', 'toner', 'black', 'external', 'ip',
      'wan', 'live', 'view', 'test', 'announcement', 'alert', 'dawn', 'dusk',
      'rising', 'setting', 'midnight', 'noon', 'series', 'bk', 'camera',
      'temperature', 'wi-fi', 'signal', 'strength'
    ];
    
    // Find the longest prefix that doesn't end with a common suffix
    for (let i = friendlyWords.length; i > 0; i--) {
      const lastWord = friendlyWords[i - 1].toLowerCase();
      if (!suffixes.includes(lastWord) || i === 1) {
        return friendlyWords.slice(0, i).join(' ');
      }
    }
    
    // If all words are suffixes, use first word or two
    if (friendlyWords.length >= 2) {
      return friendlyWords.slice(0, 2).join(' ');
    }
    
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
  
  entities.forEach(entity => {
    const deviceName = extractDevicePrefix(entity, entities);
    
    // Normalize device name for grouping (lowercase, no spaces)
    const deviceKey = deviceName.toLowerCase().replace(/\s+/g, '_');
    
    if (!grouped[deviceKey]) {
      grouped[deviceKey] = { entities: [], deviceName };
    }
    grouped[deviceKey].entities.push(entity);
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

