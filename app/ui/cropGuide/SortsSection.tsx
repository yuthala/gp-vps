import { getDataForCropPage } from '@/app/lib/actions';
import Heading from '../Heading';
import SortCard from '@/app/ui/sortCards/SortCard';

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
    <section className="mx-auto w-full max-w-7xl px-4 py-12 lg:py-20">
			<Heading level={2} className="mb-6 md:mb-9 capitalize text-center">{section.title}: сорта</Heading>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 md:gap-6">
			  {section.items.map((item, index) => (
			    <SortCard key={`${item.id}-${index}`} item={item} />
        ))}
      </ul>
    </section>
  );
}