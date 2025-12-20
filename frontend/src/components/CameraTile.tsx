// Camera snapshot display component

import { useState } from 'react';
import { getCameraSnapshotUrlNew, getCameraStreamUrl } from '../utils/api';
import type { Entity } from '../types';

interface CameraTileProps {
  entity: Entity;
}

export function CameraTile({ entity }: CameraTileProps) {
  const [imageError, setImageError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);

  const snapshotUrl = getCameraSnapshotUrlNew(entity.entity_id);
  const streamUrl = getCameraStreamUrl(entity.entity_id);
  const timestamp = Date.now();

  const handleRefresh = () => {
    setImageError(false);
    setIsStreaming(false);
    setRefreshKey(prev => prev + 1);
  };

  const handleImageError = () => {
    setImageError(true);
  };

  const toggleStream = () => {
    setIsStreaming(!isStreaming);
    setImageError(false);
    if (!isStreaming) {
      setRefreshKey(prev => prev + 1);
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-gray-100">{entity.name}</h3>
        <div className="flex gap-2">
          <button
            onClick={toggleStream}
            className={`px-3 py-1 rounded text-sm transition-colors ${
              isStreaming
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-gray-700 hover:bg-gray-600 text-gray-200'
            }`}
          >
            {isStreaming ? 'Stop Stream' : 'Live Stream'}
          </button>
          <button
            onClick={handleRefresh}
            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded text-sm transition-colors"
          >
            Refresh
          </button>
        </div>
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
            src={isStreaming ? `${streamUrl}?t=${timestamp}` : `${snapshotUrl}?t=${timestamp}`}
            alt={entity.name}
            onError={handleImageError}
            className="w-full h-full object-contain"
          />
        )}
      </div>
      
      <div className="mt-3">
        <a
          href={`/api/cameras/${entity.entity_id}/snapshot?t=${Date.now()}`}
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

