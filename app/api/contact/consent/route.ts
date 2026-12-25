import { NextResponse } from 'next/server';
import postgres from 'postgres';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    if (typeof body !== 'object' || body === null) {
      return NextResponse.json({ error: 'Invalid consent data' }, { status: 400 });
    }

    const { consentType, versionAgreed } = body as Record<string, unknown>;
    if (consentType !== 'personal_data_processing' || versionAgreed !== '1.0.1') {
      return NextResponse.json({ error: 'Invalid consent data' }, { status: 400 });
    }

    const forwardedFor = req.headers.get('x-forwarded-for');
    const ipAddress =
      forwardedFor?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      '127.0.0.1';

    await sql`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`;
    await sql`
      CREATE TABLE IF NOT EXISTS consent_logs (
        id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
        customer_id UUID REFERENCES users(id) ON DELETE CASCADE,
        consent_type VARCHAR(50) NOT NULL,
        version_agreed VARCHAR(10) NOT NULL,
        ip_address INET NOT NULL,
        signed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      )
    `;
    await sql`
      INSERT INTO consent_logs (customer_id, consent_type, version_agreed, ip_address)
      VALUES (NULL, ${consentType}, ${versionAgreed}, ${ipAddress})
    `;

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Contact consent logging error', error);
    return NextResponse.json({ error: 'Unable to save consent' }, { status: 500 });
  }
}
