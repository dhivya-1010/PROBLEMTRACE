import { NextRequest } from "next/server";
import { problemDiscoveryService } from "@/lib/services/problemDiscoveryService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const viewerUserId = searchParams.get("userId") || undefined;
    const limit = Number(searchParams.get("limit") || 4);
    const result = await problemDiscoveryService.getRelatedProblems(id, viewerUserId, limit);
    return jsonOk(result);
  } catch (err) {
    return jsonError(err);
  }
}
