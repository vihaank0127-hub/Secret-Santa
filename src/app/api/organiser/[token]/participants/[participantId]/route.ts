import { handleApiError, ok } from "@/server/http";
import { removeParticipant } from "@/server/services/group-service";

export const dynamic = "force-dynamic";

/** Removes a participant before the draw. Locked afterwards. */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ token: string; participantId: string }> },
) {
  try {
    const { token, participantId } = await context.params;
    return ok(await removeParticipant(token, participantId));
  } catch (error) {
    return handleApiError(error);
  }
}
