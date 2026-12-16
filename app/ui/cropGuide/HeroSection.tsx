import Image from 'next/image';
import type { CropGuide } from '@/app/lib/dbActions/crop_guidesDBactions';

export default function HeroSection({ cropGuide }: { cropGuide: CropGuide }) {
  return (
    <section className="relative">
      <div className="relative h-96 w-full md:h-144">
        <Image
          src={cropGuide.hero_image_url}
          alt={cropGuide.hero_image_alt || cropGuide.name}
          fill
          priority
          unoptimized
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-black/35" />
        <h1 className="absolute inset-0 flex items-center justify-center px-4 text-center text-4xl font-bold text-white md:text-6xl">
          {cropGuide.name}
        </h1>
      </div>
    </section>
  );
}