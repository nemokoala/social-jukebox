"use client";

import { Copy, House } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { buttonVariants } from "@/components/ui/button";
import { Vinyl } from "@/components/brand/Vinyl";
import { cn } from "@/lib/utils";

interface RoomHeaderProps {
  title: string;
  code: string;
  subtitle?: React.ReactNode;
  isHost?: boolean;
  onCopy?: () => void;
  rightElement?: React.ReactNode;
}

const codeChip =
  // eslint-disable-next-line no-restricted-syntax -- 규칙 도입 전부터 있던 임의 값. 화면을 다시 디자인할 때 토큰으로 옮긴다.
  "tabular inline-flex h-6 items-center gap-1.5 rounded-sm bg-primary-soft px-2 font-mono text-xs font-bold tracking-[0.18em] text-primary-soft-foreground";

export function RoomHeader({
  title,
  code,
  subtitle,
  isHost,
  onCopy,
  rightElement,
}: RoomHeaderProps) {
  const t = useTranslations("Common");
  const tHost = useTranslations("HostRoom");
  return (
    <header className="sticky top-0 z-20 flex h-(--comp-header-h) shrink-0 items-center gap-2 border-b border-border bg-background px-3 sm:gap-3 sm:px-5">
      <Link
        href="/"
        aria-label={t("home")}
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "-ml-1",
        )}
      >
        <House />
      </Link>
      <Vinyl className="hidden size-8 sm:block" />
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base leading-tight font-bold tracking-tight sm:text-lg">
          {title}
        </h1>
        <div className="mt-0.5 flex min-w-0 items-center gap-2 text-xs text-muted-foreground sm:text-sm">
          {subtitle && (
            <span className="hidden truncate md:inline">{subtitle}</span>
          )}
          {isHost && onCopy ? (
            // eslint-disable-next-line no-restricted-syntax -- 방 코드 칩 전체가 복사 동작이다. Button 모양과 다르다.
            <button
              type="button"
              onClick={onCopy}
              aria-label={`${tHost("btn_copy_code")} ${code}`}
              className={cn(
                codeChip,
                "cursor-pointer transition-colors hover:bg-primary-soft-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              )}
            >
              {code}
              <Copy className="size-3 opacity-70" />
            </button>
          ) : (
            <span className={codeChip}>{code}</span>
          )}
        </div>
      </div>

      {rightElement && <div className="shrink-0">{rightElement}</div>}
    </header>
  );
}
