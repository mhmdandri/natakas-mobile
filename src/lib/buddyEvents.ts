import type { BuddyReactionId } from "@/types/buddy";

export type BuddyBurstType = "income" | "expense" | "transfer";

export type BuddyReactionEvent = {
  type: NonNullable<BuddyReactionId>;
  tag: string;
  message: string;
  burstType?: BuddyBurstType;
  burstLabel?: string;
  durationMs?: number;
  delayMs?: number;
};

type Listener = (event: BuddyReactionEvent) => void;

const listeners = new Set<Listener>();

export function emitBuddyReaction(event: BuddyReactionEvent) {
  listeners.forEach((listener) => listener(event));
}

export function subscribeBuddyReaction(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function formatShortRupiah(value: number): string {
  const n = Math.round(Number(value || 0));
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}jt`;
  }
  if (n >= 1_000) {
    return `${Math.round(n / 1_000)}rb`;
  }
  return `${n}`;
}
