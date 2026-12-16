import { notFound } from 'next/navigation';
import CropGuideForm from '@/app/ui/dashboard/CropGuide/CropGuideForm';
import { getCropGuideById } from '@/app/lib/dbActions/crop_guidesDBactions';

export default async function EditCropGuidePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const guideId = Number(id);
  if (!Number.isSafeInteger(guideId) || guideId <= 0) notFound();

  const guide = await getCropGuideById(guideId);
  if (!guide) notFound();

  return (
    <div className="mx-auto w-full max-w-2xl rounded-xl bg-white p-6 shadow-sm">
      <h1 className="mb-6 text-2xl font-medium">Редактировать справочник культуры</h1>
      <CropGuideForm guide={guide} />
    </div>
  );
}
