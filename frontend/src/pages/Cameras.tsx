// Cameras page with camera wall

import { useMemo } from 'react';
import { useEntities } from '../hooks/useEntities';
import { usePins } from '../hooks/usePins';
import { CameraTile } from '../components/CameraTile';

export function Cameras() {
  const { entities } = useEntities();
  const { pins } = usePins();

  const cameraEntities = useMemo(() => {
    return entities.filter(e => e.domain === 'camera');
  }, [entities]);

  const pinnedCameras = useMemo(() => {
    return cameraEntities.filter(e => pins.pinned.includes(e.entity_id));
  }, [cameraEntities, pins.pinned]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-6">Cameras</h1>

        {pinnedCameras.length === 0 ? (
          <div className="bg-gray-800 rounded-lg p-8 border border-gray-700 text-center text-gray-400">
            <div className="text-4xl mb-4">📷</div>
            <div>No pinned cameras found.</div>
            <div className="text-sm mt-2">Pin camera entities from the Security page to see them here.</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pinnedCameras.map(entity => (
              <CameraTile key={entity.entity_id} entity={entity} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

