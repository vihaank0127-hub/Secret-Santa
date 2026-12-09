import { handleApiError, ok } from "@/server/http";
import { getOrganiserView } from "@/server/services/group-service";

export const dynamic = "force-dynamic";

/**
 * Organiser dashboard data.
 * Requires the private organiser token. The response never contains
 * assignments or wishlists — the organiser cannot see who drew whom.
 */
export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    return ok(await getOrganiserView(token));
  } catch (error) {
    return handleApiError(error);
  }
}
