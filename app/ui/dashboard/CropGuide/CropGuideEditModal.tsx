import { XMarkIcon } from '@heroicons/react/24/outline';
import CropGuideForm from '@/app/ui/dashboard/CropGuide/CropGuideForm';
import type { CropGuide } from '@/app/lib/dbActions/crop_guidesDBactions';

export default function CropGuideEditModal({ guide }: { guide: CropGuide }) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4">
      <section
        aria-labelledby="edit-crop-guide-title"
        className="relative max-h-full w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-2xl"
      >
        <a
          href="/dashboard/crop-guides"
          aria-label="Закрыть редактирование"
          title="Закрыть"
          className="absolute right-4 top-4 rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
        >
          <XMarkIcon className="h-5 w-5" />
        </a>
        <h1 id="edit-crop-guide-title" className="mb-6 pr-12 text-2xl font-medium">
          Редактировать справочник культуры
        </h1>
        <CropGuideForm guide={guide} />
      </section>
    </div>
  );
}
