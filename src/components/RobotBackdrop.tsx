import { useEffect, useRef } from "react";

type Props = {
  className?: string;
  intensity?: "subtle" | "hero";
};

export default function RobotBackdrop({ className = "", intensity = "subtle" }: Props) {
  const frame = useRef<number | null>(null);
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const render = () => {
      current.current.x += (target.current.x - current.current.x) * 0.08;
      current.current.y += (target.current.y - current.current.y) * 0.08;
      root.style.setProperty("--robot-x", `${current.current.x.toFixed(2)}px`);
      root.style.setProperty("--robot-y", `${current.current.y.toFixed(2)}px`);
      root.style.setProperty("--robot-rx", `${(current.current.y * -0.045).toFixed(2)}deg`);
      root.style.setProperty("--robot-ry", `${(current.current.x * 0.045).toFixed(2)}deg`);
      frame.current = requestAnimationFrame(render);
    };

    const move = (event: PointerEvent) => {
      if (reduceMotion.matches) return;
      const x = (event.clientX / window.innerWidth - 0.5) * 2;
      const y = (event.clientY / window.innerHeight - 0.5) * 2;
      target.current = { x: Math.max(-1, Math.min(1, x)) * (intensity === "hero" ? 16 : 10), y: Math.max(-1, Math.min(1, y)) * (intensity === "hero" ? 12 : 8) };
    };
    const leave = () => { target.current = { x: 0, y: 0 }; };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", leave);
    frame.current = requestAnimationFrame(render);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", leave);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [intensity]);

  return (
    <div ref={stage} className={`robot-stage pointer-events-none fixed inset-0 overflow-hidden ${className}`} aria-hidden="true">
      <div className="robot-depth robot-depth-back" />
      <img src="/robot-bg.webp" alt="" className="robot-image robot-drift" />
      <div className="robot-depth robot-depth-front" />
      <div className="robot-vignette" />
      <div className="robot-scan" />
    </div>
  );
}
