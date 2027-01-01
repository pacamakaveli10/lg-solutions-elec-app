import { NextRequest, NextResponse } from "next/server";
import { verifySessionCookie } from "@/lib/session";

// Protège toutes les pages sauf la connexion et l'API d'authentification.
export async function middleware(req: NextRequest) {
  const secret = process.env.SESSION_SECRET;
  const cookie = req.cookies.get("lg_session")?.value;
  const ok = secret
    ? await verifySessionCookie(cookie, secret)
    : false;
  if (!ok) {
    const url = req.nextUrl.clone();
    url.pathname = "/connexion";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api/auth|connexion|_next/static|_next/image|favicon.ico).*)",
  ],
};
