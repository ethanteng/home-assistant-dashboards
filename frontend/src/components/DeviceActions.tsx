// Device-level bulk actions dropdown component

import { useState, useRef, useEffect } from 'react';
import { ChevronDownIcon, CheckIcon, PinIcon, PinFilledIcon, EyeIcon, EyeOffIcon } from './icons';
import type { Entity } from '../types';

interface DeviceActionsProps {
  entities: Entity[];
  pinnedCount: number;
  hiddenCount: number;
  onPinAll: () => void;
  onUnpinAll: () => void;
  onHideAll: () => void;
  onUnhideAll: () => void;
}

export function DeviceActions({
  entities,
  pinnedCount,
  hiddenCount,
  onPinAll,
  onUnpinAll,
  onHideAll,
  onUnhideAll,
}: DeviceActionsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const allPinned = pinnedCount === entities.length;
  const nonePinned = pinnedCount === 0;
  const allHidden = hiddenCount === entities.length;
  const noneHidden = hiddenCount === 0;

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isOpen]);

  const handlePinClick = () => {
    if (allPinned) {
      onUnpinAll();
    } else {
      onPinAll();
    }
    setIsOpen(false);
  };

  const handleHideClick = () => {
    if (allHidden) {
      onUnhideAll();
    } else {
      onHideAll();
    }
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded text-sm font-medium transition-colors"
        aria-label="Device actions"
        aria-expanded={isOpen}
      >
        <span>Actions</span>
        <ChevronDownIcon size={14} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-lg z-50 overflow-hidden">
          <div className="py-1">
            <button
              onClick={handlePinClick}
              disabled={false}
              className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
                allPinned
                  ? 'bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              {allPinned ? (
                <>
                  <CheckIcon size={14} className="text-yellow-400" />
                  <PinFilledIcon size={14} className="text-yellow-400" />
                  <span>Unpin All</span>
                </>
              ) : (
                <>
                  <div className="w-3.5" />
                  <PinIcon size={14} />
                  <span>Pin All</span>
                </>
              )}
            </button>

            <button
              onClick={handleHideClick}
              disabled={false}
              className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
                allHidden
                  ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              {allHidden ? (
                <>
                  <CheckIcon size={14} className="text-red-400" />
                  <EyeOffIcon size={14} className="text-red-400" />
                  <span>Unhide All</span>
                </>
              ) : (
                <>
                  <div className="w-3.5" />
                  <EyeIcon size={14} />
                  <span>Hide All</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

