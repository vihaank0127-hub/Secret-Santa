import { handleApiError, ok } from "@/server/http";
import { revealAssignment } from "@/server/services/participant-service";

export const dynamic = "force-dynamic";

/** The only endpoint that ever returns an assignment. One participant, one name. */
export async function POST(_request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    return ok(await revealAssignment(token));
  } catch (error) {
    return handleApiError(error);
  }
}
