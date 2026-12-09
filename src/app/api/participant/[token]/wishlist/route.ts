import type { NextRequest } from "next/server";
import { firstIssue, wishlistItemSchema } from "@/lib/validation";
import { fail, handleApiError, ok } from "@/server/http";
import { addWishlistItem } from "@/server/services/wishlist-service";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail(400, "invalid_json", "The request body could not be read.");
    }

    const parsed = wishlistItemSchema.safeParse(body);
    if (!parsed.success) return fail(422, "validation_failed", firstIssue(parsed.error));

    return ok(await addWishlistItem(token, parsed.data), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
