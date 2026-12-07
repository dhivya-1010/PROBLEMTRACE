import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AppError, jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new AppError("Authentication required", 401);
    }

    const { data, error } = await supabase
      .from("user_preferences")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      throw new AppError(error.message, 500);
    }

    return jsonOk(data || null);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new AppError("Authentication required", 401);
    }

    const body = await request.json();
    const payload = {
      user_id: user.id,
      theme: body.theme,
      accent_color: body.accentColor,
      font_family: body.fontFamily,
      font_size: body.fontSize,
      layout_density: body.layoutDensity,
      reduced_motion: Boolean(body.reducedMotion),
      high_contrast: Boolean(body.highContrast),
      language: body.language,
      notif_likes: Boolean(body.notifLikes),
      notif_comments: Boolean(body.notifComments),
      notif_follows: Boolean(body.notifFollows),
      notif_messages: Boolean(body.notifMessages),
      notif_email: Boolean(body.notifEmail),
      profile_visibility: body.profileVisibility,
      allow_follows: Boolean(body.allowFollows),
    };

    const { data, error } = await supabase
      .from("user_preferences")
      .upsert(payload, { onConflict: "user_id" })
      .select("*")
      .single();

    if (error) {
      throw new AppError(error.message, 400);
    }

    return jsonOk(data);
  } catch (err) {
    return jsonError(err);
  }
}
