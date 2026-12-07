import { NextRequest } from "next/server";
import { userService } from "@/lib/services/userService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(_request.url);
    const user = await userService.getUser(id, searchParams.get("viewerId") || undefined);
    return jsonOk(user);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const updated = await userService.updateUser(id, body);
    return jsonOk(updated);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PUT(request: NextRequest, context: RouteParams) {
  return PATCH(request, context);
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    await userService.deleteUser(id);
    return jsonOk({ deleted: true, id });
  } catch (err) {
    return jsonError(err);
  }
}
