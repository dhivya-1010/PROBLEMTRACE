import { NextResponse } from "next/server";

export class AppError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "AppError";
    this.status = status;
  }
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function jsonError(err: unknown, fallbackStatus = 500) {
  if (err instanceof AppError) {
    return NextResponse.json(
      { ok: false, error: err.message },
      { status: err.status }
    );
  }

  if (err instanceof SyntaxError) {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  const message =
    err instanceof Error ? err.message : "Internal server error";
  return NextResponse.json(
    { ok: false, error: message },
    { status: fallbackStatus }
  );
}
