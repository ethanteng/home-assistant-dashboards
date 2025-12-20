// Reusable entity display card

import { useState } from 'react';
import { PinButton } from './PinButton';
import { EntityDetailsModal } from './EntityDetailsModal';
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
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (compact) {
    return (
      <>
        <div className="bg-gray-800 rounded-lg p-3 border border-gray-700 pr-20 relative">
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-gray-200 truncate pr-2">
              {entity.name}
            </div>
            <div className="text-xs text-gray-400 mt-1">{entity.domain}</div>
            <div className="text-xs text-gray-500 mt-0.5 truncate">{entity.entity_id}</div>
            <div className="text-xs text-gray-300 mt-1">
              State: <span className="font-mono">{entity.state}</span>
            </div>
          </div>
          {(onPin || onUnpin || onHide) && (
            <div className="absolute top-2 right-2 z-10">
              <PinButton
                isPinned={isPinned}
                isHidden={isHidden}
                onPin={onPin || (() => {})}
                onUnpin={onUnpin || (() => {})}
                onHide={onHide || (() => {})}
                onUnhide={onHide || (() => {})}
                compact
              />
            </div>
          )}
          <button
            onClick={() => setIsModalOpen(true)}
            className="mt-2 text-xs text-blue-400 hover:text-blue-300 transition-colors"
          >
            View Details
          </button>
        </div>
        <EntityDetailsModal
          entity={entity}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
        />
      </>
    );
  }

  return (
    <>
      <div className="bg-gray-800 rounded-lg p-4 md:p-6 border border-gray-700">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg md:text-xl font-semibold text-gray-100 truncate">
              {entity.name}
            </h3>
            <p className="text-sm text-gray-400 mt-1">{entity.domain}</p>
            <p className="text-xs text-gray-500 mt-0.5 truncate">{entity.entity_id}</p>
            <p className="text-sm text-gray-300 mt-2">
              State: <span className="font-mono">{entity.state}</span>
            </p>
          </div>
          {(onPin || onUnpin || onHide) && (
            <div className="ml-2">
              <PinButton
                isPinned={isPinned}
                isHidden={isHidden}
                onPin={onPin || (() => {})}
                onUnpin={onUnpin || (() => {})}
                onHide={onHide || (() => {})}
                onUnhide={onHide || (() => {})}
                compact
              />
            </div>
          )}
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="mt-3 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-colors text-sm"
        >
          View Full Details
        </button>
      </div>
      <EntityDetailsModal
        entity={entity}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}

