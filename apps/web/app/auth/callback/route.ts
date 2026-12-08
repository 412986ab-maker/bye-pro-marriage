import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "../../../lib/supabase/server";

function safeNextPath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/account";
  }

  try {
    const base = "https://same-origin.invalid";
    const target = new URL(value, base);
    if (target.origin !== base) return "/account";
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return "/account";
  }
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextPath = safeNextPath(url.searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(new URL(nextPath, url.origin));
    }
  }

  const failurePath = nextPath === "/reset-password"
    ? "/forgot-password?notice=recovery-link-invalid"
    : "/login?notice=confirmation-failed";

  return NextResponse.redirect(new URL(failurePath, url.origin));
}
