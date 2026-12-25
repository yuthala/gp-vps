import { NextResponse } from 'next/server';
import { sendContactFormEmail } from '@/app/lib/email';

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    if (typeof body !== 'object' || body === null) {
      return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
    }

    const { name, email, message, consentAccepted } = body as Record<string, unknown>;
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof message !== 'string' ||
      consentAccepted !== true
    ) {
      return NextResponse.json({ error: 'All fields and consent are required' }, { status: 400 });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();
    if (
      cleanName.length === 0 ||
      cleanName.length > 200 ||
      cleanMessage.length === 0 ||
      cleanMessage.length > 300 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      return NextResponse.json({ error: 'Please enter valid form details' }, { status: 400 });
    }

    await sendContactFormEmail({
      name: cleanName,
      email: cleanEmail,
      message: cleanMessage,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Contact form submission error', error);
    return NextResponse.json({ error: 'Unable to send your message right now' }, { status: 500 });
  }
}
