import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-lg border border-[#64FFDA]/40 bg-[#64FFDA]/10 font-medium text-[#64FFDA] transition-colors hover:bg-[#64FFDA]/20 whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'min-h-[40px] px-3 py-2 text-xs' : 'min-h-[44px] w-full px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-lg border border-[#64FFDA]/40 bg-[#64FFDA]/10 font-medium text-[#64FFDA] transition-colors hover:bg-[#64FFDA]/20 whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'min-h-[40px] px-3 py-2 text-xs' : 'min-h-[44px] w-full px-4 py-2.5 text-sm'
          }`}
        >
          <Share className="h-4 w-4 shrink-0" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-xl border border-[#1E3A5F] bg-[#112240] p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[#E6F1FF]">
                  Install A&amp;B Tires on iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-[#8892B0] hover:bg-[#1D3458] hover:text-[#E6F1FF]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[#CCD6F6]">
                <li>
                  1. Tap the <strong className="text-[#64FFDA]">Share</strong> button
                  in the Safari toolbar.
                </li>
                <li>
                  2. Scroll down and tap{' '}
                  <strong className="text-[#64FFDA]">Add to Home Screen</strong>.
                </li>
                <li>3. Tap Add to launch A&amp;B Tires offline anytime.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-lg bg-[#64FFDA] px-4 py-2.5 text-sm font-semibold text-[#0A192F] transition-colors hover:bg-[#4CD8B8]"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
