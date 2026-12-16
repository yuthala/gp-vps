import Link from 'next/link';
import Image from 'next/image';
import { PlusIcon, ArrowsPointingOutIcon, PencilIcon } from '@heroicons/react/24/outline';
import { lusitana } from '@/app/ui/fonts';
import { getCropGuides } from '@/app/lib/dbActions/crop_guidesDBactions';
import { cropGuideJsonToText } from '@/app/lib/cropGuideFormat';
import CropGuideDeleteButton from '@/app/ui/dashboard/CropGuide/CropGuideDeleteButton';

export default async function CropGuidesPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string }>;
}) {
  const params = await searchParams;
  const query = params.query?.trim() ?? '';
  const cropGuides = await getCropGuides(query);

  return (
    <div className="w-full">
      <h1 className={`${lusitana.className} text-2xl`}>Справочник культур</h1>

      <form method="GET" className="mt-4 flex items-center gap-2 md:mt-8">
        <input
          name="query"
          defaultValue={query}
          placeholder="Поиск культур..."
          className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm outline-none focus:border-green-500 md:max-w-md"
        />
        <button
          type="submit"
          className="h-10 rounded-lg bg-green-600 px-4 text-sm font-medium text-white hover:bg-green-500"
        >
          Найти
        </button>
      </form>

      <Link
        href="/dashboard/crop-guides/create"
        className="mt-6 flex h-10 w-fit items-center gap-2 rounded-lg bg-green-600 px-4 text-sm font-medium text-white hover:bg-green-500"
      >
        Добавить <PlusIcon className="h-5 w-5" />
      </Link>

      <div className="mt-6 flow-root">
        <div className="inline-block min-w-full align-middle">
          <div className="overflow-x-auto rounded-lg bg-gray-50 p-2">
            <table className="min-w-full text-gray-900">
              <thead className="text-left text-sm font-normal">
                <tr>
                  <th className="px-4 py-5 font-medium sm:pl-6">Культура</th>
                  <th className="px-3 py-5 font-medium">Slug</th>
                  <th className="px-3 py-5 font-medium">Hero image</th>
                  <th className="px-3 py-5 font-medium">Hero image alt</th>
                  <th className="px-3 py-5 font-medium">Описание</th>
                  <th className="px-3 py-5 font-medium">Разделы</th>
                  <th className="px-3 py-5 font-medium">Created at</th>
                  <th className="px-3 py-5 font-medium">Updated at</th>
                  <th className="px-3 py-5 font-medium">Действия</th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {cropGuides.length > 0 ? (
                  cropGuides.map((guide) => (
                    <tr key={guide.id} className="border-b text-sm last-of-type:border-none">
                      <td className="whitespace-nowrap py-3 pl-6 pr-3">{guide.name}</td>
                      <td className="px-3 py-3">{guide.slug}</td>
                      <td className="px-3 py-3">
                        <Image
                          src={guide.hero_image_url}
                          alt={guide.hero_image_alt || guide.name}
                          width={96}
                          height={64}
                          unoptimized
                          className="h-16 w-24 rounded-md object-cover"
                        />
                      </td>
                      <td className="max-w-xs px-3 py-3 wrap-break-words">
                        {guide.hero_image_alt || '—'}
                      </td>
                      <td className="max-w-xs px-3 py-3">{guide.meta_description || '—'}</td>
                      <td className="max-w-sm px-3 py-3">
                        <div className="line-clamp-3 whitespace-pre-wrap wrap-break-words text-gray-700">
                          {cropGuideJsonToText(guide.sections)}
                        </div>
                        <Link
                          href={`/dashboard/crop-guides/${guide.id}/sections`}
                          className="mt-2 inline-flex items-center gap-2 rounded-md border px-3 py-2 hover:bg-gray-100"
                          aria-label={`Развернуть разделы: ${guide.name}`}
                        >
                          Развернуть
                          <ArrowsPointingOutIcon className="h-5 w-5" />
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-gray-600">
                        {guide.created_at?.toLocaleString('ru-RU') || '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-gray-600">
                        {guide.updated_at?.toLocaleString('ru-RU') || '—'}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/dashboard/crop-guides/${guide.id}/edit`}
                            className="inline-flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          >
                            <PencilIcon className="h-4 w-4" />
                            Edit
                          </Link>
                          <CropGuideDeleteButton id={guide.id} />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-sm text-gray-500">
                      {query ? 'Культуры не найдены' : 'Справочник культур пуст'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
