import { createClient } from "@/lib/supabase/server";
import { supabaseProfileService } from "@/lib/supabase/profileFollowService";
import { AppError, jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      throw new AppError("Authentication required", 401);
    }

    const profile = await supabaseProfileService.getProfile(user.id, user.id);
    return jsonOk(profile);
  } catch (err) {
    return jsonError(err);
  }
}
