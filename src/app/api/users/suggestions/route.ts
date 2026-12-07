import { NextRequest } from "next/server";
import { userService } from "@/lib/services/userService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId") || undefined;
    const limitParam = searchParams.get("limit");
    const limit = limitParam ? Math.max(1, Math.min(20, parseInt(limitParam, 10) || 6)) : 6;
    const suggestions = await userService.suggestUsers(userId || "");
    return jsonOk(suggestions);
  } catch (err) {
    return jsonError(err);
  }
}
