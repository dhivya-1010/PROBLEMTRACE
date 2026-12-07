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

    const [profileRes, postsRes, commentsRes, likesRes, bookmarksRes, prefsRes] =
      await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("posts").select("*").eq("author_id", user.id),
        supabase.from("comments").select("*").eq("author_id", user.id),
        supabase.from("likes").select("*").eq("user_id", user.id),
        supabase.from("bookmarks").select("*").eq("user_id", user.id),
        supabase
          .from("user_preferences")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

    return jsonOk({
      exportedAt: new Date().toISOString(),
      user: { id: user.id, email: user.email },
      profile: profileRes.data || null,
      preferences: prefsRes.data || null,
      posts: postsRes.data || [],
      comments: commentsRes.data || [],
      likes: likesRes.data || [],
      bookmarks: bookmarksRes.data || [],
    });
  } catch (err) {
    return jsonError(err);
  }
}
