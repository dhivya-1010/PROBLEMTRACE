import { createClient } from "@/lib/supabase/server";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createClient();

    const [
      { data: publicPosts, error: postsError },
      { count: totalPublicProblems },
      { count: solutionsCompleted },
      { count: activeContributors },
      { count: communitiesFormed },
    ] = await Promise.all([
      supabase
        .from("posts")
        .select("id, post_code, title, description, category, status, skills, created_at")
        .eq("visibility", "public")
        .order("created_at", { ascending: false })
        .limit(6),
      supabase
        .from("posts")
        .select("id", { count: "exact", head: true })
        .eq("visibility", "public"),
      supabase
        .from("posts")
        .select("id", { count: "exact", head: true })
        .eq("visibility", "public")
        .eq("status", "Solved"),
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("communities").select("id", { count: "exact", head: true }),
    ]);

    if (postsError) {
      return jsonOk({
        problems: [],
        stats: {
          totalPublicProblems: 0,
          activeContributors: 0,
          solutionsCompleted: 0,
          communitiesFormed: 0,
        },
      });
    }

    return jsonOk({
      problems: publicPosts || [],
      stats: {
        totalPublicProblems: totalPublicProblems ?? 0,
        activeContributors: activeContributors ?? 0,
        solutionsCompleted: solutionsCompleted ?? 0,
        communitiesFormed: communitiesFormed ?? 0,
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}
