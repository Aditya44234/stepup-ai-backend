import type { NextRequest } from "next/server";
import { ValidationError } from "@/shared/errors";

/**
 * Safely parses a JSON request body. Route handlers/controllers should never
 * call `request.json()` directly, since a malformed body throws a raw
 * SyntaxError that would otherwise bypass our structured error envelope.
 */
export async function parseJsonBody(request: NextRequest): Promise<unknown> {
  const text = await request.text();
  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    throw new ValidationError("Request body must be valid JSON");
  }
}
