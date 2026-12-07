import {
  getAuthenticatedUserId,
  supabaseProfileService,
} from "@/lib/supabase/profileFollowService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const viewerId = await getAuthenticatedUserId();
    const users = await supabaseProfileService.listProfiles(viewerId ?? undefined);
    return jsonOk(users);
  } catch (err) {
    return jsonError(err);
  }
}
