import { createClient } from "@/lib/supabase/server";
import { AppError, jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function DELETE() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new AppError("Authentication required", 401);
    }

    // Delete user's own profile & cascading content if RLS allows, then sign out.
    // Full auth.users deletion requires SUPABASE_SERVICE_ROLE_KEY on the server.
    await supabase.from("profiles").delete().eq("id", user.id);
    await supabase.auth.signOut();

    return jsonOk({
      deletedProfile: true,
      authUserDeleted: false,
      message:
        "Your session has been signed out. Full auth-user deletion requires server-side admin configuration.",
    });
  } catch (err) {
    return jsonError(err);
  }
}
