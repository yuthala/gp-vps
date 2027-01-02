import bcrypt from 'bcrypt';
import postgres from 'postgres';
import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { sendVerificationEmail } from '@/app/lib/email'

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

function getRegistrationMeta(request: Request) {
  const forwardedFor = request.headers.get('x-forwarded-for');
  const ip = forwardedFor?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || '127.0.0.1';
  const device = request.headers.get('user-agent') || 'unknown';

  return {
    registration_ip: ip,
    registration_device: device,
  };
}

function generateToken() {
  try {
    // Node's crypto in edge/runtime
    //const { randomBytes } = require('crypto');
    return randomBytes(32).toString('hex');
  } catch (e) {
    console.log(e)
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { phone, email, password, consentAccepted } = body;
    if (typeof phone !== 'string' || typeof email !== 'string' || typeof password !== 'string' || !phone || !email || !password) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }
    if (consentAccepted !== true) {
      return NextResponse.json({ error: 'Personal data consent is required' }, { status: 400 });
    }
    if (!/^\+7\(\d{3}\)-\d{3} \d{2} \d{2}$/.test(phone)) {
      return NextResponse.json({ error: 'Invalid phone number' }, { status: 400 });
    }
    const phoneNumber = phone.replace(/\D/g, '');

    const existing = await sql`SELECT id FROM users WHERE LOWER(email) = LOWER(${email}) AND date_deleted IS NULL LIMIT 1`;
    if (existing.length) {
      return NextResponse.json({ error: 'Email already in use' }, { status: 409 });
    }

    await sql`
      DELETE FROM client_profiles cp
      USING users u
      WHERE cp.user_id = u.id
        AND u.date_deleted IS NOT NULL
        AND (LOWER(cp.email) = LOWER(${email}) OR cp.phone_number = ${phoneNumber})
    `;

    const existingPhone = await sql`
      SELECT user_id
      FROM client_profiles
      WHERE phone_number = ${phoneNumber}
      LIMIT 1
    `;
    if (existingPhone.length) {
      return NextResponse.json({ error: 'Phone number already in use' }, { status: 409 });
    }

    const { registration_ip, registration_device } = getRegistrationMeta(req);
    const hashed = await bcrypt.hash(password, 10);
    const token = generateToken();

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

    await sql.begin(async (transaction) => {
      const [user] = await transaction`
        INSERT INTO users (
          role,
          email,
          password_hash,
          is_email_verified,
          email_verification_token,
          email_verified_at,
          registration_ip,
          registration_device,
          created_at
        )
        VALUES (
          'customer',
          ${email},
          ${hashed},
          false,
          ${token},
          NULL,
          ${registration_ip},
          ${registration_device},
          NOW()
        )
        RETURNING id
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
          ${user.id},
          NULL,
          NULL,
          ${email},
          ${phoneNumber},
          0.00,
          'Standard'
        )
      `;

      await transaction`
        INSERT INTO consent_logs (customer_id, consent_type, version_agreed, ip_address)
        VALUES (${user.id}, 'personal_data_processing', '1.0.1', ${registration_ip})
      `;
    });

    const base = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const verifyUrl = `${base.replace(/\/$/, '')}/api/auth/verify?token=${token}`;

    let emailSent = false;
    try {
      const delivery = await sendVerificationEmail(email, verifyUrl, email);
      emailSent = delivery.provider === 'smtp';
    } catch (error) {
      console.error('Error sending verification email', error);
    }

    return NextResponse.json({ ok: true, verifyUrl, emailSent }, { status: 201 });
  } catch (err) {
    console.error('Signup error', err);
    if (typeof err === 'object' && err !== null && 'code' in err && err.code === '23505') {
      return NextResponse.json({ error: 'Email or phone number already in use' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
