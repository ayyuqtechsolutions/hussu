"use client";

import { useEffect, useState } from "react";

/** The visitor's own time and date, straight from their device and ticking. */
export function LiveTime() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer = 0;
    // Waits for the next full second each time, so it never drifts.
    const tick = () => {
      setNow(new Date());
      timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="mt-6">
      <time
        dateTime={now.toISOString()}
        className="block font-display text-[clamp(2.1rem,1.5rem+1.9vw,3rem)] leading-none font-light tracking-[0.01em] whitespace-nowrap text-ink tabular-nums"
      >
        {now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
      </time>
      <p className="mt-4 font-sans text-[0.98rem] leading-relaxed text-ink/80">
        {now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
      </p>
    </div>
  );
}
