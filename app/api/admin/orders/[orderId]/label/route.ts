import postgres from 'postgres';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isAuthorizedAdminSession } from '@/app/lib/adminAuth';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

function getErrorMessage(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || !('message' in value)) return null;
  return typeof value.message === 'string' ? value.message : null;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const origin = request.headers.get('origin');
    if (origin && new URL(origin).origin !== new URL(request.url).origin) {
      return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
    }

    const cookie = request.headers.get('cookie') ?? '';
    const sessionToken = cookie.match(/(?:^|;\s*)session_token=([^;]+)/)?.[1];
    if (!await isAuthorizedAdminSession(sessionToken)) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const { orderId } = await params;
    if (!z.string().uuid().safeParse(orderId).success) {
      return NextResponse.json({ error: 'Invalid order ID.' }, { status: 400 });
    }

    const orders = await sql<{ yandex_request_id: string | null }[]>`
      SELECT COALESCE(
        yandex_request_id,
        yandex_offers_response->'confirmation'->>'request_id'
      ) AS yandex_request_id
      FROM orders
      WHERE order_id = ${orderId}
      LIMIT 1
    `;
    const order = orders[0];
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    if (!order.yandex_request_id) {
      return NextResponse.json(
        { error: 'This order has no confirmed Yandex delivery request.' },
        { status: 409 }
      );
    }

    const token = process.env.YANDEX_DELIVERY_TOKEN?.trim();
    if (!token) {
      return NextResponse.json({ error: 'YANDEX_DELIVERY_TOKEN is not configured.' }, { status: 503 });
    }

    const yandexResponse = await fetch(
      'https://b2b-authproxy.taxi.yandex.net/api/b2b/platform/request/generate-labels',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          request_ids: [order.yandex_request_id],
          generate_type: 'one',
          label_size_mm: '58x40',
          language: 'ru',
        }),
      }
    );

    if (!yandexResponse.ok) {
      const yandexBody: unknown = await yandexResponse.json().catch(() => null);
      console.error('[Yandex request/generate-labels] Request failed:', yandexBody);
      return NextResponse.json(
        { error: getErrorMessage(yandexBody) ?? 'Yandex could not generate the delivery label.' },
        { status: 502 }
      );
    }

    if (!yandexResponse.body || !yandexResponse.headers.get('content-type')?.includes('application/pdf')) {
      console.error('[Yandex request/generate-labels] Invalid PDF response.');
      return NextResponse.json(
        { error: 'Yandex returned an invalid delivery label.' },
        { status: 502 }
      );
    }

    return new Response(yandexResponse.body, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="yandex-label-${orderId}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('[Admin order label] Failed:', error);
    return NextResponse.json({ error: 'Unable to download the order label.' }, { status: 500 });
  }
}
