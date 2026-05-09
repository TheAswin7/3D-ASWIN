import { useEffect, useRef } from "react";
import { useHasHover, useReducedMotion } from "../lib/hooks";

const TRAIL_COUNT = 7;

export default function CursorTrail() {
  const hasHover = useHasHover();
  const reduced = useReducedMotion();
  const headRef = useRef<HTMLDivElement>(null);
  const ghostRefs = useRef<(HTMLDivElement | null)[]>([]);
  const target = useRef({ x: 0, y: 0 });
  const positions = useRef(
    Array.from({ length: TRAIL_COUNT + 1 }, () => ({ x: 0, y: 0 }))
  );
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!hasHover || reduced) return;

    document.body.classList.add("cursor-none");

    const onMove = (e: MouseEvent) => {
      target.current.x = e.clientX;
      target.current.y = e.clientY;
    };
    window.addEventListener("mousemove", onMove);

    const tick = () => {
      const arr = positions.current;
      arr[0].x += (target.current.x - arr[0].x) * 0.35;
      arr[0].y += (target.current.y - arr[0].y) * 0.35;
      for (let i = 1; i < arr.length; i++) {
        arr[i].x += (arr[i - 1].x - arr[i].x) * 0.32;
        arr[i].y += (arr[i - 1].y - arr[i].y) * 0.32;
      }
      if (headRef.current) {
        headRef.current.style.transform = `translate3d(${arr[0].x}px, ${arr[0].y}px, 0) translate(-50%, -50%)`;
      }
      ghostRefs.current.forEach((node, idx) => {
        if (!node) return;
        const p = arr[idx + 1];
        node.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%)`;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      document.body.classList.remove("cursor-none");
      window.removeEventListener("mousemove", onMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [hasHover, reduced]);

  if (!hasHover || reduced) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[300] hidden md:block">
      {Array.from({ length: TRAIL_COUNT }).map((_, i) => {
        const size = 6 + (TRAIL_COUNT - i) * 1.2;
        const opacity = (1 - i / TRAIL_COUNT) * 0.35;
        return (
          <div
            key={i}
            ref={(el) => { ghostRefs.current[i] = el; }}
            className="fixed top-0 left-0 rounded-full bg-orange-500 mix-blend-screen"
            style={{
              width: size,
              height: size,
              opacity,
              filter: "blur(2px)",
            }}
          />
        );
      })}
      <div
        ref={headRef}
        className="fixed top-0 left-0 w-3 h-3 rounded-full bg-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.9)]"
      />
    </div>
  );
}
