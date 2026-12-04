import { NextResponse } from "next/server";
import {
  appBaseUrl,
  createSession,
  googleConfigured,
  setSessionCookie,
  upsertGoogleUser,
} from "@/lib/auth";
import { seedDemoData } from "@/lib/data";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const err = url.searchParams.get("error");
  if (err) {
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(err)}`, request.url));
  }
  if (!googleConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", request.url));
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieHeader = request.headers.get("cookie") ?? "";
  const savedState = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith("oauth_state="))
    ?.slice("oauth_state=".length);

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL("/login?error=invalid_state", request.url));
  }

  const redirectUri = `${appBaseUrl(request)}/api/auth/google/callback`;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
      client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) {
    return NextResponse.redirect(new URL("/login?error=token_exchange", request.url));
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    return NextResponse.redirect(new URL("/login?error=token_exchange", request.url));
  }

  const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { authorization: `Bearer ${tokenJson.access_token}` },
  });
  if (!profileRes.ok) {
    return NextResponse.redirect(new URL("/login?error=profile", request.url));
  }
  const profile = (await profileRes.json()) as {
    sub: string;
    email?: string;
    name?: string;
    picture?: string;
  };
  if (!profile.email) {
    return NextResponse.redirect(new URL("/login?error=no_email", request.url));
  }

  const user = await upsertGoogleUser({
    googleId: profile.sub,
    email: profile.email,
    name: profile.name || profile.email.split("@")[0],
    avatarUrl: profile.picture ?? null,
  });
  await seedDemoData(user);
  const session = await createSession(user);
  await setSessionCookie(session);

  const res = NextResponse.redirect(new URL("/dashboard", request.url));
  res.cookies.set("oauth_state", "", { path: "/", maxAge: 0 });
  return res;
}
