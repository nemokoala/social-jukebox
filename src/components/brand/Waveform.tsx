import { cn } from "@/lib/utils";

// 막대 높이(%)는 고정 값이다. 무작위로 만들면 서버·클라이언트 렌더가 어긋난다.
const BARS = [38, 70, 52, 92, 64, 80, 44, 72, 56, 30];

interface WaveformProps {
  className?: string;
  /** 재생 중이면 막대가 오르내린다. */
  active?: boolean;
  bars?: number;
}

/** 사운드 파형. 재생 상태 표시와 장식에 같은 모양으로 쓴다. */
export function Waveform({ className, active = false, bars = 5 }: WaveformProps) {
  return (
    <span
      aria-hidden="true"
      // eslint-disable-next-line no-restricted-syntax -- 파형 막대 사이 2px. 브랜드 모티프의 고정 치수다.
      className={cn("inline-flex h-4 items-end gap-[2px]", className)}
    >
      {BARS.slice(0, bars).map((height, i) => (
        <span
          key={i}
          className={cn(
            "w-[3px] rounded-full bg-current",
            active && "animate-wave",
          )}
          style={{
            height: `${height}%`,
            animationDelay: active ? `${(i % 5) * -0.18}s` : undefined,
          }}
        />
      ))}
    </span>
  );
}
