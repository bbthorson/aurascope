export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function median(xs: readonly number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** What is left of 1 after `days`, halving every `halfLife`. */
export const halving = (days: number, halfLife: number) => 0.5 ** (days / halfLife);
