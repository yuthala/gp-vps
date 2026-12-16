'use client';

import { useRouter } from 'next/navigation';

export default function CropGuideSectionsCloseButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.back()}
      aria-label="Закрыть разделы"
      title="Закрыть"
      className="shrink-0 rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-500 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2"
    >
      Закрыть
    </button>
  );
}
