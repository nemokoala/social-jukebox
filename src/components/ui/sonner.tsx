"use client";

import type { CSSProperties } from "react";
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

// 색과 모서리는 styles/nemo.css의 --comp-toast-*가 정한다. 성공·오류 색은 richColors를 줄 때만 쓰인다.
// 위치·지속 시간·richColors·closeButton은 앱이 <Toaster />에 준다.
const tokens = {
  "--normal-bg": "var(--comp-toast-bg)",
  "--normal-text": "var(--comp-toast-fg)",
  "--normal-border": "var(--comp-toast-border)",
  "--success-bg": "var(--comp-toast-success-bg)",
  "--success-text": "var(--comp-toast-success-fg)",
  "--success-border": "var(--comp-toast-success-border)",
  "--error-bg": "var(--comp-toast-error-bg)",
  "--error-text": "var(--comp-toast-error-fg)",
  "--error-border": "var(--comp-toast-error-border)",
  "--border-radius": "var(--comp-toast-radius)",
} as CSSProperties;

function Toaster({ style, ...props }: ToasterProps) {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={(resolvedTheme ?? "system") as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      {...props}
      // 앱이 style을 넘겨도 토큰 매핑은 남긴다.
      style={{ ...tokens, ...style }}
    />
  );
}

export { Toaster };
