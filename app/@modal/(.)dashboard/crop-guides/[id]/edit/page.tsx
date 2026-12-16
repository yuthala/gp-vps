import { notFound } from 'next/navigation';
import CropGuideEditModal from '@/app/ui/dashboard/CropGuide/CropGuideEditModal';
import { getCropGuideById } from '@/app/lib/dbActions/crop_guidesDBactions';

export default async function EditCropGuideModalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const guideId = Number(id);
  if (!Number.isSafeInteger(guideId) || guideId <= 0) notFound();

  const guide = await getCropGuideById(guideId);
  if (!guide) notFound();

  return <CropGuideEditModal guide={guide} />;
}
