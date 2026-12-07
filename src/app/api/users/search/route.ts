import { NextRequest } from "next/server";
import {
  getAuthenticatedUserId,
  supabaseProfileService,
} from "@/lib/supabase/profileFollowService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";
    const viewerId = await getAuthenticatedUserId();
    const users = await supabaseProfileService.searchProfiles(
      q,
      viewerId ?? undefined
    );
    return jsonOk(users);
  } catch (err) {
    return jsonError(err);
  }
}
