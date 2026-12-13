import { cn } from "@/lib/utils";

interface VinylProps {
  className?: string;
  /** 재생 중이면 천천히 돈다(움직임 줄이기 설정에서는 멈춘다). */
  spinning?: boolean;
}

/** JukeRoom 의 상징인 레코드 한 장. 로고와 빈 플레이어 화면에 같은 모양으로 쓴다. */
export function Vinyl({ className, spinning = false }: VinylProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={cn("shrink-0", spinning && "animate-record", className)}
    >
      <circle
        cx="24"
        cy="24"
        r="23.5"
        strokeWidth="1"
        className="fill-record stroke-record-edge"
      />
      {[20, 16.5, 13].map((r) => (
        <circle
          key={r}
          cx="24"
          cy="24"
          r={r}
          fill="none"
          strokeWidth="0.8"
          className="stroke-record-groove"
        />
      ))}
      {/* 빛 반사: 레코드가 돌고 있다는 것을 정지 화면에서도 읽히게 한다 */}
      <path
        d="M24 4a20 20 0 0 1 14.1 5.9"
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="stroke-record-groove"
      />
      <circle cx="24" cy="24" r="8.5" className="fill-record-label" />
      <circle cx="24" cy="24" r="1.8" className="fill-background" />
    </svg>
  );
}

/** 레코드 마크 + 글자. 헤더와 홈에서 쓴다. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 font-extrabold tracking-tight",
        className,
      )}
    >
      <Vinyl className="size-[1.4em]" />
      <span>
        Juke<span className="text-primary">Room</span>
      </span>
    </span>
  );
}
