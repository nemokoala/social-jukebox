import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useTranslations } from "next-intl";

interface VolumeDialProps {
  value: number;
  onChange: (value: number) => void;
}

export function VolumeDial({ value, onChange }: VolumeDialProps) {
  const t = useTranslations("Index");
  const dial = useRef<HTMLSpanElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    start: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    const element = dial.current;
    if (!element) return;
    function adjust(event: WheelEvent) {
      if (!event.deltaY || event.ctrlKey) return;
      event.preventDefault();
      onChange(value - Math.sign(event.deltaY) * 5);
    }
    element.addEventListener("wheel", adjust, { passive: false });
    return () => element.removeEventListener("wheel", adjust);
  }, [value, onChange]);

  function start(event: PointerEvent<HTMLSpanElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      start: value,
      moved: false,
    };
  }

  function move(event: PointerEvent<HTMLSpanElement>) {
    const initial = drag.current;
    if (!initial || !event.currentTarget.hasPointerCapture(event.pointerId))
      return;
    const dx = event.clientX - initial.x;
    const dy = initial.y - event.clientY;
    if (!initial.moved && Math.hypot(dx, dy) < 4) return;
    initial.moved = true;
    onChange(initial.start + (dx + dy) / 1.6);
  }

  function finish(event: PointerEvent<HTMLSpanElement>) {
    if (!drag.current || !event.isPrimary) return;
    if (!drag.current.moved) {
      // A tap on the rim selects an angle. A center tap just reveals the level.
      const box = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - box.left - box.width / 2;
      const y = event.clientY - box.top - box.height / 2;
      if (Math.hypot(x, y) > 6) {
        const angle = (Math.atan2(x, -y) * 180) / Math.PI - 10;
        onChange(50 + (angle < -180 ? angle + 360 : angle) / 2.7);
      }
    }
    drag.current = null;
  }

  function keydown(event: KeyboardEvent<HTMLSpanElement>) {
    const levels: Record<string, number> = {
      ArrowUp: value + 1,
      ArrowRight: value + 1,
      ArrowDown: value - 1,
      ArrowLeft: value - 1,
      PageUp: value + 10,
      PageDown: value - 10,
      Home: 0,
      End: 100,
    };
    if (!Object.hasOwn(levels, event.key)) return;
    event.preventDefault();
    onChange(levels[event.key]);
  }

  return (
    <span
      className="dial volume-dial"
      ref={dial}
      tabIndex={0}
      role="slider"
      aria-label={t("volume")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={value + "%"}
      style={
        { "--dial-angle": (value - 50) * 2.7 + "deg" } as React.CSSProperties
      }
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      onKeyDown={keydown}
    >
      <span aria-hidden="true" className="volume-scale" />
      <span aria-hidden="true" className="volume-reading">
        VOL {value}%
      </span>
    </span>
  );
}
