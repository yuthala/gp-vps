import { cropGuideJsonToText } from '@/app/lib/cropGuideFormat';
import CropGuideSectionsCloseButton from '@/app/ui/dashboard/CropGuide/CropGuideSectionsCloseButton';
import type { CropGuide } from '@/app/lib/dbActions/crop_guidesDBactions';

export default function CropGuideSectionsView({ guide }: { guide: CropGuide }) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4">
      <section
        aria-labelledby="crop-guide-sections-title"
        className="flex max-h-full w-full max-w-4xl flex-col rounded-xl bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b p-6">
          <h1 id="crop-guide-sections-title" className="text-2xl font-semibold">
            Разделы: {guide.name}
          </h1>
          <CropGuideSectionsCloseButton />
        </header>
        <div className="overflow-y-auto p-6">
          <pre className="whitespace-pre-wrap wrap-break-words font-sans text-sm leading-6 text-gray-800">
            {cropGuideJsonToText(guide.sections)}
          </pre>
        </div>
      </section>
    </div>
  );
}
