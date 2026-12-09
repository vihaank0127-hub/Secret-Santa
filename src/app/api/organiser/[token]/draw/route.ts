import { handleApiError, ok } from "@/server/http";
import { startDraw } from "@/server/services/draw-service";

export const dynamic = "force-dynamic";

/** Runs the draw once, on the server, with cryptographically secure randomness. */
export async function POST(_request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    return ok(await startDraw(token));
  } catch (error) {
    return handleApiError(error);
  }
}
