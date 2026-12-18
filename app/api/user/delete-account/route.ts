import postgres from 'postgres';
import { NextResponse } from 'next/server';
import { invalidateSessionValidationCache } from '@/app/lib/redis';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

export async function DELETE(req: Request) {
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

    const sessionTokens = await sql.begin(async (transaction) => {
      const activeSessions = await transaction<{ session_token: string }[]>`
        SELECT session_token
        FROM sessions
        WHERE user_id = ${userId}
      `;

      await transaction`DELETE FROM client_profiles WHERE user_id = ${userId}`;
      await transaction`DELETE FROM sessions WHERE user_id = ${userId}`;
      await transaction`DELETE FROM users WHERE id = ${userId}`;

      return activeSessions.map((row) => row.session_token);
    });

    await Promise.all(sessionTokens.map((sessionToken) => invalidateSessionValidationCache(sessionToken)));

    const response = NextResponse.json({ ok: true });
    response.cookies.set('session_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
    return response;
  } catch (error) {
    console.error('Account deletion error', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
