// Pin/unpin/hide controls component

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
          className={`p-1 rounded ${
            isPinned
              ? 'bg-yellow-600 text-yellow-100'
              : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
          } transition-colors`}
          title={isPinned ? 'Unpin' : 'Pin'}
        >
          📌
        </button>
        <button
          onClick={isHidden ? onUnhide : onHide}
          className={`p-1 rounded ${
            isHidden
              ? 'bg-red-600 text-red-100'
              : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
          } transition-colors`}
          title={isHidden ? 'Unhide' : 'Hide'}
        >
          {isHidden ? '👁️' : '👁️‍🗨️'}
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      {isPinned ? (
        <button
          onClick={onUnpin}
          className="px-3 py-1 bg-yellow-600 hover:bg-yellow-700 text-yellow-100 rounded text-sm transition-colors"
        >
          Unpin
        </button>
      ) : (
        <button
          onClick={onPin}
          className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded text-sm transition-colors"
        >
          Pin
        </button>
      )}
      {isHidden ? (
        <button
          onClick={onUnhide}
          className="px-3 py-1 bg-red-600 hover:bg-red-700 text-red-100 rounded text-sm transition-colors"
        >
          Unhide
        </button>
      ) : (
        <button
          onClick={onHide}
          className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded text-sm transition-colors"
        >
          Hide
        </button>
      )}
    </div>
  );
}

