'use server';

import postgres from 'postgres';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

export type CropGuideJsonValue =
  | string
  | number
  | boolean
  | null
  | CropGuideJsonValue[]
  | { [key: string]: CropGuideJsonValue };

export interface CropGuide {
  id: number;
  slug: string;
  name: string;
  hero_image_url: string;
  hero_image_alt: string | null;
  sections: CropGuideJsonValue[];
  gallery: CropGuideJsonValue[];
  meta_description: string | null;
  created_at: Date | null;
  updated_at: Date | null;
}

export interface CreateCropGuideInput {
  slug: string;
  name: string;
  hero_image_url: string;
  hero_image_alt?: string | null;
  sections?: CropGuideJsonValue[];
  gallery?: CropGuideJsonValue[];
  meta_description?: string | null;
}

export type UpdateCropGuideInput = Partial<CreateCropGuideInput>;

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

export async function getCropGuides(): Promise<CropGuide[]> {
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