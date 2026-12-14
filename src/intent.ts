/**
 * Keyword intent detection.
 *
 * Deliberately dumb: a keyword list is auditable, cheap and testable. It is also
 * brittle for slang, which is why R7.1 routes unclear intent to a person and why
 * the README recommends replacing this with an agent bot classifier once volume
 * justifies it.
 */

export type Intent = "price" | "buy" | "access" | "breakage" | "refund" | "renewal" | "deletion" | "unknown";

export const INTENT_KEYWORDS: Record<Exclude<Intent, "unknown">, readonly string[]> = {
  price: ["harga", "biaya", "tarif", "price", "pricing", "paket", "berapa", "cost"],
  buy: ["beli", "order", "pesan", "checkout", "bayar", "transfer", "invoice", "buy"],
  access: ["akses", "login", "masuk", "akun", "aktivasi", "undangan", "password", "otp"],
  breakage: ["error", "gagal", "tidak bisa", "gak bisa", "blank", "lemot", "bug", "rusak", "crash"],
  refund: ["refund", "kembalikan", "batal", "uang kembali", "kecewa", "tipu", "lapor"],
  renewal: ["perpanjang", "perpanjangan", "habis", "langganan", "renew", "expired", "kadaluarsa"],
  deletion: ["hapus data", "hapus akun", "delete my data", "gdpr", "privasi", "jangan kirim lagi", "unsubscribe"],
};

export interface IntentResult {
  readonly intent: Intent;
  readonly matched: readonly string[];
  /** 0 means "no signal at all". Never treat a low score as a decision. */
  readonly confidence: number;
}

export function detectIntent(text: string): IntentResult {
  const haystack = text.toLowerCase();
  let best: Intent = "unknown";
  let bestMatched: readonly string[] = [];

  for (const [intent, words] of Object.entries(INTENT_KEYWORDS) as [Exclude<Intent, "unknown">, readonly string[]][]) {
    const matched = words.filter((word) => haystack.includes(word));
    if (matched.length > bestMatched.length) {
      best = intent;
      bestMatched = matched;
    }
  }

  const confidence = bestMatched.length === 0 ? 0 : Math.min(1, 0.4 + 0.2 * bestMatched.length);
  return { intent: best, matched: bestMatched, confidence };
}
