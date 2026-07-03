import { logger } from "./logger";

interface KtpaApiResponse {
  nia?: string;
  status?: string;
}

/**
 * Checks an advocate's membership status against PERADI's public e-KTPA
 * lookup API (the same source used by https://www.peradi.org/ktpa).
 *
 * Returns "aktif" or "tidak_aktif" when the check succeeds, or "pending"
 * when the external service is unreachable/unexpected — leaving the
 * status for manual admin review rather than blocking registration.
 */
export async function checkNiaStatus(nia: string): Promise<"aktif" | "tidak_aktif" | "pending"> {
  const trimmed = nia.trim();
  if (!trimmed) return "pending";

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://sia.derucode.com:8000/api/v1/ktpa?nia=${encodeURIComponent(trimmed)}`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      logger.warn({ nia: trimmed, status: res.status }, "NIA verification API returned non-OK status");
      return "pending";
    }

    const data = (await res.json()) as KtpaApiResponse;
    if (!data.status) return "pending";

    return data.status.toLowerCase() === "aktif" ? "aktif" : "tidak_aktif";
  } catch (err) {
    logger.warn({ nia: trimmed, err }, "NIA verification check failed, leaving status pending");
    return "pending";
  }
}
