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
    const problem = await problemDiscoveryService.getProblemById(id, viewerUserId);
    return jsonOk(problem);
  } catch (err) {
    return jsonError(err);
  }
}
