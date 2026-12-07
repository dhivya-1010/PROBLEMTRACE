import { NextRequest } from "next/server";
import { problemDiscoveryService } from "@/lib/services/problemDiscoveryService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const viewerUserId = searchParams.get("userId") || undefined;
    const limit = Number(searchParams.get("limit") || 5);
    const result = await problemDiscoveryService.getTrendingProblems(viewerUserId, limit);
    return jsonOk(result);
  } catch (err) {
    return jsonError(err);
  }
}
