import { handleApiError, ok } from "@/server/http";
import { getParticipantView } from "@/server/services/participant-service";

export const dynamic = "force-dynamic";

/**
 * Private participant dashboard.
 * Includes the recipient only after that participant has explicitly revealed
 * it; their own wishlist is always included so they can keep editing it.
 */
export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    return ok(await getParticipantView(token));
  } catch (error) {
    return handleApiError(error);
  }
}
