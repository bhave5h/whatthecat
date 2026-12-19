"use client";

import { Users } from "lucide-react";
import { useEffect, useState } from "react";

export function VisitorCounter() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const alreadyCounted =
      typeof window !== "undefined" &&
      window.sessionStorage.getItem("wtc_visited") === "1";

    fetch("/api/visits", {
      method: alreadyCounted ? "GET" : "POST",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || typeof data?.count !== "number") return;
        setCount(data.count);
        if (!alreadyCounted && typeof window !== "undefined") {
          window.sessionStorage.setItem("wtc_visited", "1");
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  if (count === null) {
    return null;
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-neutral-600">
      <Users className="h-3 w-3 text-cyan-700" />
      <span>
        {count.toLocaleString()} {count === 1 ? "visit" : "visits"}
      </span>
    </span>
  );
}
