import { useEffect, useRef, useState } from "react";

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** A number that counts up to its value (and animates again when the value changes). */
export function CountUp({ to, decimals = 0, prefix = "", suffix = "", ms = 1125 }: { to: number; decimals?: number; prefix?: string; suffix?: string; ms?: number }) {
  const [shown, setShown] = useState(reduceMotion() ? to : 0);
  const from = useRef(reduceMotion() ? to : 0);
  useEffect(() => {
    if (reduceMotion()) return setShown(to);
    const start = performance.now();
    const begin = from.current;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      setShown(begin + (to - begin) * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
      else from.current = to;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, ms]);
  return (
    <span className="tabular-nums">
      {prefix}
      {shown.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}
