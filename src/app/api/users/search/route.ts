import { NextRequest } from "next/server";
import { userService } from "@/lib/services/userService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";
    const viewerId = searchParams.get("viewerId") || searchParams.get("viewerUserId") || undefined;
    const users = await userService.searchUsers(q, viewerId);
    return jsonOk(users);
  } catch (err) {
    return jsonError(err);
  }
}
