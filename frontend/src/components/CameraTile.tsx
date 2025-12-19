// Camera snapshot display component

import { useState } from 'react';
import { getCameraSnapshotUrl } from '../utils/api';
import type { Entity } from '../types';

interface CameraTileProps {
  entity: Entity;
}

export function CameraTile({ entity }: CameraTileProps) {
  const [imageError, setImageError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const imageUrl = getCameraSnapshotUrl(entity.entity_id);
  const timestamp = Date.now();

  const handleRefresh = () => {
    setImageError(false);
    setRefreshKey(prev => prev + 1);
  };

  const handleImageError = () => {
    setImageError(true);
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-gray-100">{entity.name}</h3>
        <button
          onClick={handleRefresh}
          className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded text-sm transition-colors"
        >
          Refresh
        </button>
      </div>
      
      <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
        {imageError ? (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <div className="text-4xl mb-2">📷</div>
              <div className="text-sm">Failed to load image</div>
            </div>
          </div>
        ) : (
          <img
            key={`${entity.entity_id}-${refreshKey}-${timestamp}`}
            src={`${imageUrl}?t=${timestamp}`}
            alt={entity.name}
            onError={handleImageError}
            className="w-full h-full object-contain"
          />
        )}
      </div>
      
      <div className="mt-3">
        <a
          href={`/api/camera/snapshot/${entity.entity_id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full text-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
        >
          View Full Size
        </a>
      </div>
    </div>
  );
}

