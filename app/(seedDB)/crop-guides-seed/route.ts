import postgres from 'postgres';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

type AuthorizedUser = {
  email: string;
  role: string;
};

async function getAuthorizedUser(request: Request): Promise<AuthorizedUser | null> {
  const token = request.headers
    .get('cookie')
    ?.match(/(?:^|;\s*)session_token=([^;]+)/)?.[1];

  if (!token) return null;

  const users = await sql<AuthorizedUser[]>`
    SELECT u.email, u.role
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.session_token = ${token}
      AND s.expires > ${new Date()}
    LIMIT 1
  `;

  return users[0] ?? null;
}

async function seedCropGuides(request: Request): Promise<Response> {
  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  if (!adminEmail) {
    throw new Error('ADMIN_EMAIL is not configured.');
  }

  const user = await getAuthorizedUser(request);
  if (
    !user ||
    user.role !== 'admin' ||
    user.email.toLowerCase() !== adminEmail.toLowerCase()
  ) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  await sql.begin(async (transaction) => {
    await transaction`
      CREATE TABLE IF NOT EXISTS crop_guides (
        id SERIAL PRIMARY KEY,
        slug VARCHAR(100) UNIQUE NOT NULL,
        name VARCHAR(150) NOT NULL,
        hero_image_url TEXT NOT NULL,
        hero_image_alt VARCHAR(255),
        sections JSONB NOT NULL DEFAULT '[]'::jsonb,
        gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
        meta_description VARCHAR(300),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;
  });

  return Response.json({
    success: true,
    message: 'crop_guides table created or already exists.',
  });
}

export async function GET(request: Request) {
  try {
    return await seedCropGuides(request);
  } catch (error) {
    console.error('Crop guides seed failed:', error);
    return Response.json({ error: 'Failed to create crop_guides table.' }, { status: 500 });
  }
}
