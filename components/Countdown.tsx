"use client";
import { useEffect, useState } from "react";
import { countdown } from "@/lib/format";

/** "2h 13m left" or "overdue by 5m", refreshed every 15 seconds. */
export function Countdown({ deadline }: { deadline: number }) {
  // Starts empty so the server-rendered and first client render match.
  const [now, setNow] = useState<number>();
  useEffect(() => {
    const tick = () => setNow(Math.floor(Date.now() / 1000));
    tick();
    const t = setInterval(tick, 15_000);
    return () => clearInterval(t);
  }, []);
  if (now === undefined) return null;
  return <strong>{countdown(deadline, now)}</strong>;
}
