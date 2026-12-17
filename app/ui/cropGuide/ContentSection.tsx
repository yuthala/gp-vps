import Image from 'next/image';
import type { CropGuide } from '@/app/lib/dbActions/crop_guidesDBactions';
import { cropGuideJsonToText } from '@/app/lib/cropGuideFormat';
import Heading from '../Heading';

type GuideSection = {
  title: string;
  description: string;
};

function decodeJson(value: unknown, depth = 0): unknown {
  if (depth > 8) return value;

  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      return parsed === value ? value : decodeJson(parsed, depth + 1);
    } catch {
      return value;
    }
  }

  if (Array.isArray(value)) {
    return value.map((item) => decodeJson(item, depth + 1));
  }

  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, decodeJson(item, depth + 1)])
    );
  }

  return value;
}

function normalizeText(value: unknown): string {
  return cropGuideJsonToText(decodeJson(value))
    .replace(/\\r\\n|\\n|\\r/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\/g, '')
    .replace(/[\[\]]/g, '')
    .replace(/\r\n?/g, '\n');
}

function getGuideSections(value: unknown): GuideSection[] {
  const decoded = decodeJson(value);
  const entries = Array.isArray(decoded) ? decoded : decoded == null ? [] : [decoded];
  const sections = entries.flatMap((entry): GuideSection[] => {
    if (typeof entry === 'object' && entry !== null && !Array.isArray(entry)) {
      const section = entry as Record<string, unknown>;
      if (typeof section.title === 'string' || typeof section.description === 'string') {
        return [{
          title: normalizeText(section.title),
          description: normalizeText(section.description),
        }];
      }
    }

    const description = normalizeText(entry);
    return description ? [{ title: '', description }] : [];
  });

  if (sections.length > 0) return sections;
  const fallback = normalizeText(decoded);
  return fallback ? [{ title: '', description: fallback }] : [];
}

function getGalleryImages(value: unknown): string[] {
  const decoded = decodeJson(value);
  const values: unknown[] = Array.isArray(decoded)
    ? decoded
    : decoded == null
      ? []
      : [decoded];

  return values.flatMap((entry) => {
    const text = cropGuideJsonToText(entry);
    return text
      .split(/\r?\n/)
      .map((url) => url.trim())
      .filter((url) => /^(https?:\/\/|\/)/i.test(url));
  });
}

export default function ContentSection({ cropGuide }: { cropGuide: CropGuide }) {
  const sections = getGuideSections(cropGuide.sections);
  const galleryImages = getGalleryImages(cropGuide.gallery);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 md:py-16">
      <div className="space-y-8">
        {sections.map((section, index) => (
          <article key={`${section.title}-${index}`}>
            {section.title && (
							<Heading level={4} className="mb-3 align-left">{section.title}</Heading>
            )}
            {section.description && (
              <p className="whitespace-pre-wrap leading-7 text-gray-800 text-base md:text-lg">
                {section.description}
              </p>
            )}
          </article>
        ))}
      </div>

      {galleryImages.length > 0 && (
        <div
          className={`mt-10 ${
            galleryImages.length === 1
              ? 'flex justify-center'
              : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {galleryImages.map((src, index) => (
            <div
              key={`${src}-${index}`}
              className={`relative aspect-4/3 overflow-hidden rounded-lg ${
                galleryImages.length === 1 ? 'w-full max-w-136' : ''
              }`}
            >
              <Image
                src={src}
                alt={`${cropGuide.name} — фото ${index + 1}`}
                fill
                unoptimized
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}