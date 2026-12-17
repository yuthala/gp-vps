import Image from 'next/image';
import type { CropGuide } from '@/app/lib/dbActions/crop_guidesDBactions';
import Heading from '../Heading';
import Head from 'next/head';

export default function HeroSection({ cropGuide }: { cropGuide: CropGuide }) {
  return (
    <section className="relative px-4">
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
				<Heading level={1} className="absolute inset-0 flex items-center justify-center px-4 uppercase text-center text-4xl font-bold text-white md:text-6xl">
          {cropGuide.name}
        </Heading>
      </div>
    </section>
  );
}