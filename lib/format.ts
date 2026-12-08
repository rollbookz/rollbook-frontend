/** 1234500n with 7 decimals -> "0.1234500" with thousands separators. */
export function formatUnits(amount: bigint | string, decimals: number, places = decimals): string {
  let v = typeof amount === "string" ? BigInt(amount) : amount;
  const negative = v < 0n;
  if (negative) v = -v;
  if (places < decimals) v = v / 10n ** BigInt(decimals - places);
  const d = places < decimals ? places : decimals;
  const digits = v.toString().padStart(d + 1, "0");
  const whole = digits.slice(0, digits.length - d).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = d > 0 ? `.${digits.slice(digits.length - d)}` : "";
  return `${negative ? "-" : ""}${whole}${frac}`;
}

/** Decimal string typed by a user -> integer in smallest units. Throws on bad input. */
export function parseUnits(text: string, decimals: number): bigint {
  const m = /^(\d+)(?:\.(\d*))?$/.exec(text.trim());
  if (!m) throw new Error(`"${text}" is not a positive number`);
  const frac = m[2] ?? "";
  if (frac.length > decimals) throw new Error(`at most ${decimals} decimal places`);
  return BigInt(m[1]! + frac.padEnd(decimals, "0"));
}

export const bps = (v: number) => `${(v / 100).toFixed(2)}%`;
export const shortAddr = (a: string) => `${a.slice(0, 5)}…${a.slice(-5)}`;
export const when = (unix: number) => (unix ? new Date(unix * 1000).toISOString().replace("T", " ").slice(0, 19) + "Z" : "—");

/**
 * Time to a deadline in the two largest units: "2h 13m left", "45s left",
 * "overdue by 5m". Both times are Unix seconds. A deadline that has just
 * passed reads "overdue by 0s", never "0s left".
 */
export function countdown(deadline: number, now: number): string {
  const diff = deadline - now;
  const secs = Math.abs(diff);
  const d = Math.floor(secs / 86_400);
  const h = Math.floor((secs % 86_400) / 3_600);
  const m = Math.floor((secs % 3_600) / 60);
  const s = secs % 60;
  const span = d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m` : `${s}s`;
  return diff > 0 ? `${span} left` : `overdue by ${span}`;
}

/** 18-decimal price -> "1.130987". */
export function formatPrice(price: bigint | string, places = 6): string {
  return formatUnits(BigInt(price) / 10n ** BigInt(18 - places), places);
}

export function hexToBytes(hex: string): Uint8Array {
  if (!/^([0-9a-f]{2})+$/i.test(hex)) throw new Error("not hex");
  return Uint8Array.from(hex.match(/../g)!.map((b) => parseInt(b, 16)));
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(bytes: ArrayBuffer | Uint8Array): Promise<string> {
  const buf = bytes instanceof Uint8Array ? (bytes.buffer as ArrayBuffer).slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) : bytes;
  const d = await crypto.subtle.digest("SHA-256", buf);
  return bytesToHex(new Uint8Array(d));
}
