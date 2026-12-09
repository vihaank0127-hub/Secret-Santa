import type { NextRequest } from "next/server";
import { firstIssue, joinGroupSchema } from "@/lib/validation";
import { fail, handleApiError, ok } from "@/server/http";
import { joinGroup } from "@/server/services/participant-service";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail(400, "invalid_json", "The request body could not be read.");
    }

    const parsed = joinGroupSchema.safeParse(body);
    if (!parsed.success) return fail(422, "validation_failed", firstIssue(parsed.error));

    const result = await joinGroup(code, parsed.data.name);
    return ok(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
