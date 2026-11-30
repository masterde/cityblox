import React, { useState } from 'react';
import { Download, PlusSquare, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);

  if (isInstalled) return null;
  if (!canInstall && !isIOS) return null;

  const handleClick = async () => {
    if (canInstall) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="pointer-events-auto inline-flex h-10 items-center gap-2 rounded-lg border border-[#38bdf8]/45 bg-[#121a2d]/92 px-3.5 text-xs font-semibold text-[#e2f2ff] transition-colors hover:border-[#38bdf8] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5 text-[#38bdf8]" />
        <span>Install Offline App</span>
      </button>

      {showIOSModal && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#070912]/80 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#141726] p-5 text-[#f1f5f9] shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-white">
                Play Offline on iPad / iPhone
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSModal(false)}
                aria-label="Close install instructions"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 text-[#94a3b8] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#cbd5e1]">
              Add Cityblox Battleground to your Home Screen to launch fullscreen and play anytime offline:
            </p>
            <ol className="mt-4 space-y-3 text-xs text-[#e2e8f0]">
              <li className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1e293b] text-[#38bdf8]">
                  <Share className="h-4 w-4" />
                </span>
                <span>Tap the <strong>Share</strong> button in Safari&apos;s toolbar.</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1e293b] text-[#4ee2c0]">
                  <PlusSquare className="h-4 w-4" />
                </span>
                <span>Scroll and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</span>
              </li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="pointer-events-none fixed bottom-3 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 rounded-lg border border-[#ffc857]/45 bg-[#151424]/95 px-3 py-1.5 text-[11px] font-semibold text-[#ffc857] shadow-lg">
      <WifiOff className="h-3.5 w-3.5" />
      <span>Offline Mode · Playing from local cache</span>
    </div>
  );
};
