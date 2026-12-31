import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer } from 'lucide-react';

export function QrCodeCard({
  qrToken,
  bookingId,
  slotNumber,
  floor,
  vehicleNumber,
  startTime,
  expectedExitTime,
  status,
}) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrToken, {
      width: 240,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [qrToken]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${bookingId}-qr-pass.png`;
    link.click();
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-3">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`QR pass for booking ${bookingId}`}
              className="h-44 w-44 object-contain"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="flex h-44 w-44 items-center justify-center bg-slate-100 text-xs text-slate-500">
              Generating QR...
            </div>
          )}
          <span className="mt-2 font-mono text-xs font-medium text-slate-600 tabular-nums">
            {bookingId}
          </span>
        </div>

        <div className="flex-1 space-y-4">
          <div>
            <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
              Digital Gate Pass · {status}
            </p>
            <h3 className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">
              Slot {slotNumber}
              {floor ? ` · ${floor}` : ''}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Present this QR code at the entrance or exit terminal. Staff can also verify
              your vehicle manually using booking ID or plate number.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 text-sm dark:border-slate-800">
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400">Vehicle</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {vehicleNumber}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Verification Token
              </span>
              <span className="font-mono text-xs text-slate-700 dark:text-slate-300">
                {qrToken.slice(0, 14)}...
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Scheduled Entry
              </span>
              <span className="font-mono text-xs text-slate-800 dark:text-slate-200 tabular-nums">
                {new Date(startTime).toLocaleString()}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Expected Exit
              </span>
              <span className="font-mono text-xs text-slate-800 dark:text-slate-200 tabular-nums">
                {new Date(expectedExitTime).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="no-print flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Pass
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Download QR
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
