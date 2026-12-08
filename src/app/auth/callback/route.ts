import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/";
  const type = searchParams.get("type");
  const safeNext = next.startsWith("/") ? next : "/";
  const isRecovery =
    type === "recovery" || safeNext.startsWith("/reset-password");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (isRecovery) {
        return NextResponse.redirect(`${origin}${safeNext}`);
      }
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/login?verified=1`);
    }
  }

  return NextResponse.redirect(
    `${origin}/login?error=Verification+link+is+invalid+or+has+expired`
  );
}
