import { NextRequest, NextResponse } from 'next/server';
import { authenticateUser, createToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { name, password } = await req.json();
    if (!name || !password) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });

    const user = authenticateUser(name, password);
    if (!user) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });

    const token = createToken(user);
    const res = NextResponse.json({ user, token });
    res.cookies.set('starlit-token', token, {
      httpOnly: false,   // allow JS to read it as fallback
      maxAge: 60 * 60 * 24 * 30,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
