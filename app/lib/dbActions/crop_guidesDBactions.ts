'use server';

import postgres from 'postgres';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

export type CropGuideJsonValue =
  | string
  | number
  | boolean
  | null
  | CropGuideJsonValue[]
  | { [key: string]: CropGuideJsonValue };

export interface CropGuideSection {
  [key: string]: CropGuideJsonValue;
  title: string;
  description: string;
}

export interface CropGuide {
  id: number;
  slug: string;
  name: string;
  hero_image_url: string;
  hero_image_alt: string | null;
  sections: CropGuideJsonValue;
  gallery: CropGuideJsonValue;
  meta_description: string | null;
  created_at: Date | null;
  updated_at: Date | null;
}

export interface CreateCropGuideInput {
  slug: string;
  name: string;
  hero_image_url: string;
  hero_image_alt?: string | null;
  sections?: CropGuideJsonValue;
  gallery?: CropGuideJsonValue;
  meta_description?: string | null;
}

export type UpdateCropGuideInput = Partial<CreateCropGuideInput>;

export interface CreateCropGuideFormState {
  error?: string;
  success?: boolean;
}

export type CropGuideFormResult =
  | { input: CreateCropGuideInput }
  | { error: string };

function isCropGuideSection(value: unknown): value is CropGuideSection {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;

  const section = value as Record<string, unknown>;
  return typeof section.title === 'string' && typeof section.description === 'string';
}

function parseCropGuideForm(formData: FormData): CropGuideFormResult {
  const slug = String(formData.get('slug') ?? '').trim();
  const name = String(formData.get('name') ?? '').trim();
  const heroImageUrl = String(formData.get('hero_image_url') ?? '').trim();
  const heroImageAlt = String(formData.get('hero_image_alt') ?? '').trim();
  const metaDescription = String(formData.get('meta_description') ?? '').trim();

  if (!slug || slug.length > 100) {
    return { error: 'Укажите slug длиной не более 100 символов.' };
  }
  if (!name || name.length > 150) {
    return { error: 'Укажите название длиной не более 150 символов.' };
  }
  if (!heroImageUrl) {
    return { error: 'Укажите URL главного изображения.' };
  }
  if (heroImageAlt.length > 255) {
    return { error: 'Alt-текст должен содержать не более 255 символов.' };
  }
  if (metaDescription.length > 300) {
    return { error: 'Мета-описание должно содержать не более 300 символов.' };
  }

  let parsedSections: unknown;
  try {
    parsedSections = JSON.parse(String(formData.get('sections') ?? ''));
  } catch {
    return { error: 'Не удалось прочитать список разделов.' };
  }

  if (!Array.isArray(parsedSections)) {
    return { error: 'Разделы должны содержать заголовок и описание.' };
  }

  const sections: CropGuideSection[] = [];
  for (const section of parsedSections) {
    if (!isCropGuideSection(section)) {
      return { error: 'Разделы должны содержать заголовок и описание.' };
    }

    sections.push({
      title: section.title.trim(),
      description: section.description.trim(),
    });
  }

  const input: CreateCropGuideInput = {
    slug,
    name,
    hero_image_url: heroImageUrl,
    hero_image_alt: heroImageAlt || null,
    sections,
    gallery: String(formData.get('gallery') ?? '')
      .split(/\r?\n/)
      .map((imageUrl) => imageUrl.trim())
      .filter(Boolean),
    meta_description: metaDescription || null,
  };

  return { input };
}

export async function createCropGuide(input: CreateCropGuideInput): Promise<CropGuide> {
  const [cropGuide] = await sql<CropGuide[]>`
    INSERT INTO crop_guides (
      slug,
      name,
      hero_image_url,
      hero_image_alt,
      sections,
      gallery,
      meta_description
    )
    VALUES (
      ${input.slug},
      ${input.name},
      ${input.hero_image_url},
      ${input.hero_image_alt ?? null},
      ${JSON.stringify(input.sections ?? [])}::jsonb,
      ${JSON.stringify(input.gallery ?? [])}::jsonb,
      ${input.meta_description ?? null}
    )
    RETURNING
      id,
      slug,
      name,
      hero_image_url,
      hero_image_alt,
      sections,
      gallery,
      meta_description,
      created_at,
      updated_at
  `;

  return cropGuide;
}

export async function createCropGuideFromForm(
  _previousState: CreateCropGuideFormState,
  formData: FormData
): Promise<CreateCropGuideFormState> {
  const parsed = parseCropGuideForm(formData);
  if ('error' in parsed) return parsed;

  try {
    await createCropGuide(parsed.input);
  } catch (error) {
    console.error('Failed to create crop guide:', error);
    return { error: 'Не удалось создать справочник. Проверьте slug и попробуйте ещё раз.' };
  }

  revalidatePath('/dashboard/crop-guides');
  return { success: true };
}

export async function updateCropGuideFromForm(
  _previousState: CreateCropGuideFormState,
  formData: FormData
): Promise<CreateCropGuideFormState> {
  const id = Number(formData.get('id'));
  if (!Number.isSafeInteger(id) || id <= 0) {
    return { error: 'Не удалось определить справочник для обновления.' };
  }

  const parsed = parseCropGuideForm(formData);
  if ('error' in parsed) return parsed;

  try {
    const updated = await updateCropGuide(id, parsed.input);
    if (!updated) return { error: 'Справочник не найден.' };
  } catch (error) {
    console.error('Failed to update crop guide:', error);
    return { error: 'Не удалось обновить справочник. Проверьте slug и попробуйте ещё раз.' };
  }

  revalidatePath('/dashboard/crop-guides');
  return { success: true };
}

export async function deleteCropGuideFromForm(
  _previousState: CreateCropGuideFormState,
  formData: FormData
): Promise<CreateCropGuideFormState> {
  const id = Number(formData.get('id'));
  if (!Number.isSafeInteger(id) || id <= 0) {
    return { error: 'Не удалось определить справочник для удаления.' };
  }

  try {
    const deleted = await deleteCropGuide(id);
    if (!deleted) return { error: 'Справочник не найден.' };
  } catch (error) {
    console.error('Failed to delete crop guide:', error);
    return { error: 'Не удалось удалить справочник.' };
  }

  revalidatePath('/dashboard/crop-guides');
  redirect('/dashboard/crop-guides');
}

export async function getCropGuides(query = ''): Promise<CropGuide[]> {
  const searchTerm = `%${query.trim()}%`;

  return sql<CropGuide[]>`
    SELECT
      id,
      slug,
      name,
      hero_image_url,
      hero_image_alt,
      sections,
      gallery,
      meta_description,
      created_at,
      updated_at
    FROM crop_guides
    WHERE ${query.trim() === ''} OR
      name ILIKE ${searchTerm} OR
      slug ILIKE ${searchTerm} OR
      meta_description ILIKE ${searchTerm}
    ORDER BY name ASC
  `;
}

export async function getCropGuideById(id: number): Promise<CropGuide | null> {
  const [cropGuide] = await sql<CropGuide[]>`
    SELECT
      id,
      slug,
      name,
      hero_image_url,
      hero_image_alt,
      sections,
      gallery,
      meta_description,
      created_at,
      updated_at
    FROM crop_guides
    WHERE id = ${id}
    LIMIT 1
  `;

  return cropGuide ?? null;
}

export async function getCropGuideBySlug(slug: string): Promise<CropGuide | null> {
  const [cropGuide] = await sql<CropGuide[]>`
    SELECT
      id,
      slug,
      name,
      hero_image_url,
      hero_image_alt,
      sections,
      gallery,
      meta_description,
      created_at,
      updated_at
    FROM crop_guides
    WHERE slug = ${slug}
    LIMIT 1
  `;

  return cropGuide ?? null;
}

export async function updateCropGuide(
  id: number,
  input: UpdateCropGuideInput
): Promise<CropGuide | null> {
  if (Object.values(input).every((value) => value === undefined)) {
    throw new Error('At least one crop guide field must be provided for update.');
  }

  const [cropGuide] = await sql<CropGuide[]>`
    UPDATE crop_guides
    SET
      slug = ${input.slug ?? sql`slug`},
      name = ${input.name ?? sql`name`},
      hero_image_url = ${input.hero_image_url ?? sql`hero_image_url`},
      hero_image_alt = ${
        input.hero_image_alt === undefined ? sql`hero_image_alt` : input.hero_image_alt
      },
      sections = ${
        input.sections === undefined
          ? sql`sections`
          : sql`${JSON.stringify(input.sections)}::jsonb`
      },
      gallery = ${
        input.gallery === undefined
          ? sql`gallery`
          : sql`${JSON.stringify(input.gallery)}::jsonb`
      },
      meta_description = ${
        input.meta_description === undefined ? sql`meta_description` : input.meta_description
      },
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING
      id,
      slug,
      name,
      hero_image_url,
      hero_image_alt,
      sections,
      gallery,
      meta_description,
      created_at,
      updated_at
  `;

  return cropGuide ?? null;
}

export async function deleteCropGuide(id: number): Promise<CropGuide | null> {
  const [cropGuide] = await sql<CropGuide[]>`
    DELETE FROM crop_guides
    WHERE id = ${id}
    RETURNING
      id,
      slug,
      name,
      hero_image_url,
      hero_image_alt,
      sections,
      gallery,
      meta_description,
      created_at,
      updated_at
  `;

  return cropGuide ?? null;
}