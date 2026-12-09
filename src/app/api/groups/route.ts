import type { NextRequest } from "next/server";
import { createGroupSchema, firstIssue } from "@/lib/validation";
import { fail, handleApiError, ok } from "@/server/http";
import { createGroup } from "@/server/services/group-service";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail(400, "invalid_json", "The request body could not be read.");
    }

    const parsed = createGroupSchema.safeParse(body);
    if (!parsed.success) return fail(422, "validation_failed", firstIssue(parsed.error));

    const result = await createGroup(parsed.data);
    return ok(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
