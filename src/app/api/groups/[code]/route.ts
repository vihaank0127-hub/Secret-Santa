import { handleApiError, ok } from "@/server/http";
import { getPublicGroup } from "@/server/services/group-service";

export const dynamic = "force-dynamic";

/** Public group card used by the join page — no tokens, no assignments. */
export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await context.params;
    const group = await getPublicGroup(code);
    return ok(group);
  } catch (error) {
    return handleApiError(error);
  }
}
