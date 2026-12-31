import React, { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, QrCode } from 'lucide-react';

export function QrCameraScanner({ onDetected, loading = false }) {
  const scannerId = useId().replace(/:/g, '');
  const elementId = `qr-reader-${scannerId}`;
  const scannerRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [manualToken, setManualToken] = useState('');
  const lastScannedRef = useRef('');

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch {
        // ignore stop errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    lastScannedRef.current = '';
    if (!window.isSecureContext) {
      setCameraError('The camera needs an https:// link (or localhost). Open the secure link on your phone.');
      return;
    }
    try {
      const instance = new Html5Qrcode(elementId);
      scannerRef.current = instance;
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          const trimmed = decodedText.trim();
          if (trimmed && trimmed !== lastScannedRef.current) {
            lastScannedRef.current = trimmed;
            onDetected(trimmed);
            void stopCamera();
          }
        },
        () => {
          // frame decode miss is normal
        }
      );
      setCameraActive(true);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to access device camera. Verify camera permissions or paste the QR token below.';
      setCameraError(msg);
      setCameraActive(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualToken.trim()) return;
    onDetected(manualToken.trim());
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Device Camera QR Scanner
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Scan the driver&apos;s QR pass, or enter the QR token (PKG:...) / Booking ID (PKG-...) below.
          </p>
        </div>

        {!cameraActive ? (
          <button
            type="button"
            onClick={startCamera}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Camera className="h-3.5 w-3.5" />
            Start Camera
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void stopCamera()}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300 whitespace-nowrap shrink-0"
          >
            <CameraOff className="h-3.5 w-3.5" />
            Stop Camera
          </button>
        )}
      </div>

      <div
        className={`overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-950 ${
          cameraActive ? 'min-h-[260px]' : 'flex min-h-[160px] flex-col items-center justify-center'
        }`}
      >
        {/* Only the camera library writes inside this div, so keep it empty */}
        <div id={elementId} className="w-full" />
        {!cameraActive && (
          <div className="flex flex-col items-center gap-2 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            <QrCode className="h-8 w-8 text-slate-400" />
            <span>Camera preview inactive. Click Start Camera to scan a QR pass.</span>
          </div>
        )}
      </div>

      {cameraError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
          {cameraError}
        </div>
      )}

      <form onSubmit={handleManualSubmit} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={manualToken}
          onChange={(e) => setManualToken(e.target.value)}
          placeholder="Enter QR token (PKG:...) or Booking ID (PKG-...)"
          className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
        <button
          type="submit"
          disabled={loading || !manualToken.trim()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-800 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
        >
          {loading ? 'Verifying...' : 'Verify Token'}
        </button>
      </form>
    </div>
  );
}