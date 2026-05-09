import { useEffect, useState } from "react";
import { useReducedMotion } from "../lib/hooks";

interface Props {
  text: string;
  speed?: number;
  startDelay?: number;
  className?: string;
  showCursor?: boolean;
  loop?: boolean;
}

export default function Typewriter({
  text,
  speed = 35,
  startDelay = 0,
  className = "",
  showCursor = true,
  loop = false,
}: Props) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? text : "");
  const [done, setDone] = useState(reduced);

  useEffect(() => {
    if (reduced) return;
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const start = setTimeout(function step() {
      if (i <= text.length) {
        setShown(text.slice(0, i));
        i++;
        timer = setTimeout(step, speed);
      } else {
        setDone(true);
        if (loop) {
          timer = setTimeout(() => {
            i = 0;
            setDone(false);
            step();
          }, 2200);
        }
      }
    }, startDelay);
    return () => {
      clearTimeout(start);
      clearTimeout(timer);
    };
  }, [text, speed, startDelay, reduced, loop]);

  return (
    <span className={className}>
      {shown}
      {showCursor && (
        <span
          aria-hidden
          className={`inline-block w-[0.4em] h-[1em] -mb-[0.1em] ml-1 align-middle bg-current ${
            done ? "blink-cursor" : "opacity-100"
          }`}
        />
      )}
    </span>
  );
}
