'use client';

import { useEffect } from 'react';

export default function CropGuideSaveResultModal({
  success,
  message,
  onClose,
}: {
  success: boolean;
  message: string;
  onClose?: () => void;
}) {
  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => {
      window.location.assign('/dashboard/crop-guides');
    }, 1600);

    return () => window.clearTimeout(timer);
  }, [success]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-live="polite"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-md rounded-xl bg-white p-6 text-center shadow-2xl">
        <p className={success ? 'text-lg font-semibold text-green-700' : 'text-lg font-semibold text-red-700'}>
          {message}
        </p>
        {success ? (
          <p className="mt-2 text-sm text-gray-600">Окно закроется автоматически.</p>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="mt-5 rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-500"
          >
            Закрыть
          </button>
        )}
      </div>
    </div>
  );
}
