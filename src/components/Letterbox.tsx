import { motion } from "framer-motion";
import { useReducedMotion } from "../lib/hooks";

export default function Letterbox() {
  const reduced = useReducedMotion();
  if (reduced) return null;

  const transition = { duration: 1.4, delay: 0.2, ease: [0.77, 0, 0.18, 1] as const };

  return (
    <div aria-hidden className="fixed inset-x-0 top-0 bottom-0 z-[180] pointer-events-none">
      <motion.div
        initial={{ y: 0 }}
        animate={{ y: "-100%" }}
        transition={transition}
        className="absolute inset-x-0 top-0 h-[12vh] bg-black"
      />
      <motion.div
        initial={{ y: 0 }}
        animate={{ y: "100%" }}
        transition={transition}
        className="absolute inset-x-0 bottom-0 h-[12vh] bg-black"
      />
    </div>
  );
}
