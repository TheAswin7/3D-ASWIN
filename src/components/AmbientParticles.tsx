import { useMemo } from "react";
import { useReducedMotion } from "../lib/hooks";

interface Props {
  count?: number;
}

export default function AmbientParticles({ count = 14 }: Props) {
  const reduced = useReducedMotion();

  const particles = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        size: 2 + Math.random() * 3,
        delay: Math.random() * 6,
        duration: 14 + Math.random() * 10,
        drift: (Math.random() - 0.5) * 30,
      })),
    [count]
  );

  if (reduced) return null;

  return (
    <div aria-hidden className="absolute inset-0 pointer-events-none overflow-hidden z-0">
      {particles.map((p) => (
        <span
          key={p.id}
          className="ambient-particle absolute rounded-full bg-orange-500/60"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: p.size,
            height: p.size,
            ['--drift' as any]: `${p.drift}px`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
