// Admin page showing all entities without filtering

import { useState, useMemo } from 'react';
import { useEntities } from '../hooks/useEntities';
import { usePins } from '../hooks/usePins';
import { useDevices } from '../hooks/useDevices';
import { EntityCard } from '../components/EntityCard';
import { PinButton } from '../components/PinButton';
import type { Entity } from '../types';

export function Admin() {
  const { entities } = useEntities(undefined, true); // includeAll=true
  const { pins, pin, unpin, hide, unhide } = usePins();
  const { entityToDeviceMap } = useDevices();
  const [selectedDomain, setSelectedDomain] = useState<string | null>(null);
  const [groupBy, setGroupBy] = useState<'domain' | 'device'>('domain');

  // Group entities by device using device registry
  const entitiesByDevice = useMemo(() => {
    const grouped: Record<string, { entities: Entity[]; deviceName: string }> = {};
    entities.forEach(entity => {
      const deviceInfo = entityToDeviceMap[entity.entity_id];
      const deviceId = deviceInfo?.deviceId || 'no_device';
      const deviceName = deviceInfo?.deviceName || 'No Device';

      if (!grouped[deviceId]) {
        grouped[deviceId] = { entities: [], deviceName };
      }
      grouped[deviceId].entities.push(entity);
    });
    return grouped;
  }, [entities, entityToDeviceMap]);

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
                Loading devices...
              </div>
            ) : (
              Object.entries(entitiesByDevice)
                .sort((a, b) => {
                  // Sort "no_device" to the end
                  if (a[0] === 'no_device') return 1;
                  if (b[0] === 'no_device') return -1;
                  return a[1].deviceName.localeCompare(b[1].deviceName);
                })
                .map(([deviceId, deviceData]) => {
                  const visibleDeviceEntities = deviceData.entities.filter(
                    e => !pins.hidden.includes(e.entity_id)
                  );
                  if (visibleDeviceEntities.length === 0) return null;

                  return (
                    <div key={deviceId} className="mb-6">
                      <h3 className="text-lg font-semibold mb-3 text-gray-300">
                        {deviceData.deviceName} ({visibleDeviceEntities.length})
                        {deviceId !== 'no_device' && (
                          <span className="text-xs text-gray-500 ml-2">({deviceId})</span>
                        )}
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

