// Pin/unpin/hide controls component with modern toggle buttons

import { PinIcon, PinFilledIcon, EyeIcon, EyeOffIcon } from './icons';

interface PinButtonProps {
  isPinned: boolean;
  isHidden: boolean;
  onPin: () => void;
  onUnpin: () => void;
  onHide: () => void;
  onUnhide: () => void;
  compact?: boolean;
}

export function PinButton({
  isPinned,
  isHidden,
  onPin,
  onUnpin,
  onHide,
  onUnhide,
  compact = false,
}: PinButtonProps) {
  if (compact) {
    return (
      <div className="flex gap-1">
        <button
          onClick={isPinned ? onUnpin : onPin}
          className={`p-1.5 rounded transition-all ${
            isPinned
              ? 'bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30 hover:scale-110'
              : 'bg-gray-700/50 text-gray-400 hover:bg-gray-600 hover:text-gray-300'
          }`}
          title={isPinned ? 'Unpin' : 'Pin'}
          aria-label={isPinned ? 'Unpin entity' : 'Pin entity'}
        >
          {isPinned ? (
            <PinFilledIcon size={14} className="text-yellow-400" />
          ) : (
            <PinIcon size={14} />
          )}
        </button>
        <button
          onClick={isHidden ? onUnhide : onHide}
          className={`p-1.5 rounded transition-all ${
            isHidden
              ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 hover:scale-110'
              : 'bg-gray-700/50 text-gray-400 hover:bg-gray-600 hover:text-gray-300'
          }`}
          title={isHidden ? 'Unhide' : 'Hide'}
          aria-label={isHidden ? 'Unhide entity' : 'Hide entity'}
        >
          {isHidden ? (
            <EyeOffIcon size={14} className="text-red-400" />
          ) : (
            <EyeIcon size={14} />
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={isPinned ? onUnpin : onPin}
        className={`px-3 py-1.5 rounded text-sm font-medium transition-all ${
          isPinned
            ? 'bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
        }`}
        title={isPinned ? 'Unpin' : 'Pin'}
        aria-label={isPinned ? 'Unpin entity' : 'Pin entity'}
      >
        <div className="flex items-center gap-1.5">
          {isPinned ? (
            <PinFilledIcon size={14} className="text-yellow-400" />
          ) : (
            <PinIcon size={14} />
          )}
          <span>{isPinned ? 'Unpin' : 'Pin'}</span>
        </div>
      </button>
      <button
        onClick={isHidden ? onUnhide : onHide}
        className={`px-3 py-1.5 rounded text-sm font-medium transition-all ${
          isHidden
            ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
        }`}
        title={isHidden ? 'Unhide' : 'Hide'}
        aria-label={isHidden ? 'Unhide entity' : 'Hide entity'}
      >
        <div className="flex items-center gap-1.5">
          {isHidden ? (
            <EyeOffIcon size={14} className="text-red-400" />
          ) : (
            <EyeIcon size={14} />
          )}
          <span>{isHidden ? 'Unhide' : 'Hide'}</span>
        </div>
      </button>
    </div>
  );
}
