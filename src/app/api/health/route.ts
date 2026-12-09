import { ok, publicStorageInfo } from "@/server/http";

export const dynamic = "force-dynamic";

/**
 * Health + storage status.
 *
 * Deliberately does not require a database: it reports which storage driver the
 * app is running on so the UI can be honest about persistence.
 */
export async function GET() {
  const storage = publicStorageInfo();
  return ok({
    status: "ok",
    app: "Secret Santa",
    version: "1.0.0",
    time: new Date().toISOString(),
    storage,
  });
}
