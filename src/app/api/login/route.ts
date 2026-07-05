import { NextResponse } from 'next/server';

const COOKIE_NAME = 'claimtrack_auth';
const TOKEN_EXPIRY = 30 * 24 * 60 * 60; // 30 days in seconds

export async function POST(request: Request) {
  const body = await request.json();
  const password = body.password;
  const appPassword = process.env.APP_PASSWORD;

  if (password === appPassword) {
    const response = NextResponse.json({ success: true });
    response.cookies.set(COOKIE_NAME, password, {
      httpOnly: true,
      path: '/',
      maxAge: TOKEN_EXPIRY,
    });
    return response;
  }

  return NextResponse.json({ success: false }, { status: 401 });
}
