import type { NextRequest } from "next/server";
import { firstIssue, wishlistItemSchema } from "@/lib/validation";
import { fail, handleApiError, ok } from "@/server/http";
import { removeWishlistItem, updateWishlistItem } from "@/server/services/wishlist-service";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ token: string; itemId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  try {
    const { token, itemId } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail(400, "invalid_json", "The request body could not be read.");
    }

    const parsed = wishlistItemSchema.safeParse(body);
    if (!parsed.success) return fail(422, "validation_failed", firstIssue(parsed.error));

    return ok(await updateWishlistItem(token, itemId, parsed.data));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  try {
    const { token, itemId } = await context.params;
    return ok(await removeWishlistItem(token, itemId));
  } catch (error) {
    return handleApiError(error);
  }
}
