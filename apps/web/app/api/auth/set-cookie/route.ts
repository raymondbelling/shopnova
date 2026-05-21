import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  let body: { accessToken?: string; refreshToken?: string; user?: { role: string } };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body' }, { status: 400 });
  }
  const { accessToken, refreshToken, user } = body;
  if (!accessToken || !refreshToken || !user) {
    return NextResponse.json({ ok: false, error: 'Missing fields' }, { status: 400 });
  }
  const isProd = process.env.NODE_ENV === 'production';
  const response = NextResponse.json({ ok: true, role: user.role });
  response.cookies.set('access_token', accessToken, {
    httpOnly: true, secure: isProd, maxAge: 900, path: '/', sameSite: 'lax',
  });
  response.cookies.set('refresh_token', refreshToken, {
    httpOnly: true, secure: isProd, maxAge: 604800, path: '/', sameSite: 'lax',
  });
  return response;
}
