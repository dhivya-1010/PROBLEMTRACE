import { NextRequest } from "next/server";
import { problemDiscoveryService } from "@/lib/services/problemDiscoveryService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const result = await problemDiscoveryService.listProblems({
      q: searchParams.get("q") || undefined,
      category: searchParams.get("category") || undefined,
      status: searchParams.get("status") || undefined,
      location: searchParams.get("location") || undefined,
      skill: searchParams.get("skill") || undefined,
      dateRange: (searchParams.get("dateRange") as "24h" | "7d" | "30d" | "all") || "all",
      sort: (searchParams.get("sort") as "recent" | "popular") || "recent",
      page: Number(searchParams.get("page") || 1),
      limit: Number(searchParams.get("limit") || 12),
      viewerUserId: searchParams.get("userId") || undefined,
    });
    return jsonOk(result);
  } catch (err) {
    return jsonError(err);
  }
}
