import postgres from 'postgres';
import { NextResponse } from 'next/server';
import { invalidateSessionValidationCache } from '@/app/lib/redis';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

export async function PUT(req: Request) {
  try {
    const cookie = req.headers.get('cookie') || '';
    const token = cookie.match(/session_token=([^;]+)/)?.[1];
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const session = await sql<{ id: string }[]>`
      SELECT u.id
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.session_token = ${token}
        AND s.expires > NOW()
        AND u.date_deleted IS NULL
      LIMIT 1
    `;
    const userId = session[0]?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: unknown = await req.json();
    if (typeof body !== 'object' || body === null) {
      return NextResponse.json({ error: 'Invalid profile data' }, { status: 400 });
    }

    const { firstName, lastName, email, phone } = body as Record<string, unknown>;
    if (
      typeof firstName !== 'string' ||
      typeof lastName !== 'string' ||
      typeof email !== 'string' ||
      typeof phone !== 'string'
    ) {
      return NextResponse.json({ error: 'Invalid profile data' }, { status: 400 });
    }

    const normalizedEmail = email.trim();
    const phoneNumber = phone.replace(/\D/g, '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || phoneNumber.length !== 11) {
      return NextResponse.json({ error: 'Enter a valid email and 11-digit phone number' }, { status: 400 });
    }

    await sql.begin(async (transaction) => {
      await transaction`
        UPDATE users
        SET email = ${normalizedEmail}
        WHERE id = ${userId} AND date_deleted IS NULL
      `;

      await transaction`
        INSERT INTO client_profiles (
          user_id,
          first_name,
          second_name,
          email,
          phone_number,
          bonus_balance,
          discount_group
        )
        VALUES (
          ${userId},
          ${firstName.trim()},
          ${lastName.trim()},
          ${normalizedEmail},
          ${phoneNumber},
          0.00,
          'Standard'
        )
        ON CONFLICT (user_id) DO UPDATE SET
          first_name = EXCLUDED.first_name,
          second_name = EXCLUDED.second_name,
          email = EXCLUDED.email,
          phone_number = EXCLUDED.phone_number
      `;
    });

    await invalidateSessionValidationCache(token);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Profile update error', error);
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      return NextResponse.json({ error: 'Email or phone number is already in use' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
