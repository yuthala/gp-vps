import { notFound } from 'next/navigation';
import { getCropGuideBySlug } from '@/app/lib/dbActions/crop_guidesDBactions';
import ContentSection from '@/app/ui/cropGuide/ContentSection';
import HeroSection from '@/app/ui/cropGuide/HeroSection';
import SortsSection from '@/app/ui/cropGuide/SortsSection';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Crop Guide Page',
	description: 'Detailed information about specific crops, including planting, care, and harvesting tips.',
};

export default async function CropGuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cropGuide = await getCropGuideBySlug(slug);

  if (!cropGuide) notFound();

  return (
    <main>
      <HeroSection cropGuide={cropGuide} />
      <ContentSection cropGuide={cropGuide} />
      <SortsSection slug={slug} />
    </main>
  );
}