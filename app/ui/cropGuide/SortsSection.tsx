import Image from 'next/image';
import Link from 'next/link';
import { getDataForCropPage } from '@/app/lib/actions';
import type { CropCard } from '@/app/lib/definitions';

const cropSectionIndex: Record<string, number> = {
  garlic: 0,
  onion: 1,
  shalot: 2,
};

export default async function SortsSection({ slug }: { slug: string }) {
  const sectionIndex = cropSectionIndex[slug];
  if (sectionIndex === undefined) return null;

  const { sections } = await getDataForCropPage();
  const section = sections[sectionIndex];
  if (!section) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-12">
      <h2 className="mb-6 text-3xl font-bold capitalize">{section.title}: сорта</h2>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 md:gap-6">
        {section.items.map((item: CropCard, index: number) => (
          <li
            key={`${item.id}-${index}`}
            className="flex flex-col overflow-hidden rounded-lg border border-foreground/30 bg-(--light-main)/50"
          >
            <Link href={`/catalog/${item.id}`} className="flex h-full flex-col">
              <div className="relative aspect-[2/1] w-full">
                <Image
                  src={item.imageSrc}
                  width={360}
                  height={180}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="space-y-4 p-4">
                <h3 className="text-lg font-extrabold uppercase text-(--secondary)">
                  {item.title}
                </h3>
                <p className="text-sm leading-6 text-foreground">
                  <span className="font-semibold">Особенности сорта: </span>
                  {item.cropChars}
                </p>
                <p className="text-sm leading-6 text-foreground">
                  <span className="font-semibold">Описание головки: </span>
                  {item.cropDescr}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}