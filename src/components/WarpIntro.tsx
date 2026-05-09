import { useEffect, useState } from "react";
import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { useReducedMotion } from "../lib/hooks";

const RAY_COUNT = 28;

export default function WarpIntro() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: false, margin: "-30%" });
  const [played, setPlayed] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    setPlayed(inView);
  }, [inView]);

  if (reduced) return <div ref={ref} className="absolute inset-0 pointer-events-none" />;

  return (
    <div
      ref={ref}
      aria-hidden
      className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center z-[20]"
    >
      {played &&
        Array.from({ length: RAY_COUNT }).map((_, i) => {
          const angle = (360 / RAY_COUNT) * i;
          return (
            <motion.div
              key={i}
              initial={{ scaleY: 0, opacity: 0 }}
              animate={{ scaleY: 1, opacity: 1 }}
              transition={{
                scaleY: { duration: 1.1, delay: 0.05 + (i % 4) * 0.04, ease: [0.16, 1, 0.3, 1] },
                opacity: { duration: 0.55, repeat: 1, repeatType: "reverse", ease: "easeInOut", delay: 0.05 + (i % 4) * 0.04 }
              }}
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                width: 2,
                height: "70vh",
                transformOrigin: "top center",
                transform: `translate(-50%, 0) rotate(${angle}deg)`,
                background:
                  "linear-gradient(to bottom, rgba(255,170,80,0.85), rgba(255,170,80,0))",
              }}
            />
          );
        })}
    </div>
  );
}
