// Reusable entity display card

import type { Entity } from '../types';

interface EntityCardProps {
  entity: Entity;
  onPin?: () => void;
  onUnpin?: () => void;
  onHide?: () => void;
  isPinned?: boolean;
  isHidden?: boolean;
  compact?: boolean;
}

export function EntityCard({
  entity,
  onPin,
  onUnpin,
  onHide,
  isPinned = false,
  isHidden = false,
  compact = false,
}: EntityCardProps) {
  if (compact) {
    return (
      <div className="bg-gray-800 rounded-lg p-3 border border-gray-700 pr-16">
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-gray-200 truncate">
            {entity.name}
          </div>
          <div className="text-xs text-gray-400 mt-1">{entity.domain}</div>
          <div className="text-xs text-gray-500 mt-0.5 truncate">{entity.entity_id}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-4 md:p-6 border border-gray-700">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-lg md:text-xl font-semibold text-gray-100 truncate">
            {entity.name}
          </h3>
          <p className="text-sm text-gray-400 mt-1">{entity.domain}</p>
          <p className="text-xs text-gray-500 mt-0.5 truncate">{entity.entity_id}</p>
        </div>
        {(onPin || onUnpin || onHide) && (
          <div className="flex gap-2 ml-2">
            {isPinned ? (
              <button
                onClick={onUnpin}
                className="text-yellow-400 hover:text-yellow-300 text-sm"
                title="Unpin"
              >
                📌
              </button>
            ) : (
              <button
                onClick={onPin}
                className="text-gray-400 hover:text-yellow-400 text-sm"
                title="Pin"
              >
                📌
              </button>
            )}
            {isHidden ? (
              <button
                onClick={onHide}
                className="text-red-400 hover:text-red-300 text-sm"
                title="Unhide"
              >
                👁️
              </button>
            ) : (
              <button
                onClick={onHide}
                className="text-gray-400 hover:text-gray-300 text-sm"
                title="Hide"
              >
                👁️‍🗨️
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

