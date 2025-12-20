// Admin page showing all entities without filtering

import { useState, useMemo } from 'react';
import { useEntities } from '../hooks/useEntities';
import { usePins } from '../hooks/usePins';
import { EntityCard } from '../components/EntityCard';
import { PinButton } from '../components/PinButton';
import type { Entity } from '../types';

export function Admin() {
  const { entities } = useEntities(undefined, true); // includeAll=true
  const { pins, pin, unpin, hide, unhide } = usePins();
  const [selectedDomain, setSelectedDomain] = useState<string | null>(null);

  // Group entities by domain
  const entitiesByDomain = useMemo(() => {
    const grouped: Record<string, Entity[]> = {};
    entities.forEach(entity => {
      if (!grouped[entity.domain]) {
        grouped[entity.domain] = [];
      }
      grouped[entity.domain].push(entity);
    });
    return grouped;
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

        {/* All Entities Grid */}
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

        {/* Grouped by Domain (Optional - Collapsible sections) */}
        {Object.keys(entitiesByDomain).length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Entities by Domain</h2>
            {Object.entries(entitiesByDomain)
              .sort((a, b) => a[0].localeCompare(b[0]))
              .map(([domain, domainEntities]) => {
                const visibleDomainEntities = domainEntities.filter(
                  e => !pins.hidden.includes(e.entity_id)
                );
                if (visibleDomainEntities.length === 0) return null;

                return (
                  <div key={domain} className="mb-6">
                    <h3 className="text-lg font-semibold mb-3 text-gray-300">
                      {domain} ({visibleDomainEntities.length})
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {visibleDomainEntities.map(entity => (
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
              })}
          </div>
        )}
      </div>
    </div>
  );
}

