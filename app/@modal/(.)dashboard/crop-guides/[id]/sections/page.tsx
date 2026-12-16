import { notFound } from 'next/navigation';
import CropGuideSectionsView from '@/app/ui/dashboard/CropGuide/CropGuideSectionsView';
import { getCropGuideById } from '@/app/lib/dbActions/crop_guidesDBactions';

export default async function CropGuideSectionsModalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const guideId = Number(id);
  if (!Number.isSafeInteger(guideId) || guideId <= 0) notFound();

  const guide = await getCropGuideById(guideId);
  if (!guide) notFound();

  return <CropGuideSectionsView guide={guide} />;
}
