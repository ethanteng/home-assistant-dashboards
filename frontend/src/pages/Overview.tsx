// Overview page with pinned devices

import { useMemo } from 'react';
import { useEntities } from '../hooks/useEntities';
import { usePins } from '../hooks/usePins';
import { EntityCard } from '../components/EntityCard';

export function Overview() {
  const { entities } = useEntities();
  const { pins } = usePins();

  const pinnedEntities = useMemo(() => {
    return entities.filter(e => pins.pinned.includes(e.entity_id));
  }, [entities, pins.pinned]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-6">Bella Vista Dashboard</h1>

        {/* Pinned Devices */}
        <div>
          <h2 className="text-2xl font-bold mb-4">Pinned Devices</h2>
          {pinnedEntities.length === 0 ? (
            <div className="bg-gray-800 rounded-lg p-8 border border-gray-700 text-center text-gray-400">
              No pinned devices. Pin devices from the Admin page to see them here.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pinnedEntities.map(entity => (
                <EntityCard key={entity.entity_id} entity={entity} compact />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

