import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isAuthorizedAdminSession } from '@/app/lib/adminAuth';
import { fetchOrderDetailsById } from '@/app/lib/dbActions/ordersDBActions/ordersDBActions';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const sessionToken = request.headers.get('cookie')
      ?.match(/(?:^|;\s*)session_token=([^;]+)/)?.[1];
    if (!await isAuthorizedAdminSession(sessionToken)) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const { orderId } = await params;
    if (!z.string().uuid().safeParse(orderId).success) {
      return NextResponse.json({ error: 'Invalid order ID.' }, { status: 400 });
    }

    const order = await fetchOrderDetailsById(orderId);
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });

    return NextResponse.json({ items: order.items });
  } catch (error) {
    console.error('[Admin order items] Failed:', error);
    return NextResponse.json(
      { error: 'Unable to retrieve the order items.' },
      { status: 500 }
    );
  }
}
