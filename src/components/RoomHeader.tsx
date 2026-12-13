"use client";

import { Copy, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/brand/Vinyl";
import { SearchDialog } from "./SearchDialog";
import "./room.css";

interface RoomHeaderProps {
  code: string;
  roomId?: string;
  onCopy?: () => void;
}

export function RoomHeader({ code, roomId, onCopy }: RoomHeaderProps) {
  const t = useTranslations();
  return (
    <header className="room-bar">
      <Link href="/" aria-label={t("Common.home")}>
        <Wordmark />
      </Link>
      <h1>
        {onCopy ? t("HostRoom.header_title") : t("GuestRoom.header_title")}
      </h1>
      {onCopy ? (
        // eslint-disable-next-line no-restricted-syntax -- 방 코드 칩 전체가 복사 동작이다. Button 모양과 다르다.
        <button
          className="room-code"
          onClick={onCopy}
          aria-label={t("HostRoom.btn_copy_code") + " " + code}
        >
          {code}
          <Copy size={15} />
        </button>
      ) : (
        <span className="room-code">{code}</span>
      )}
      {roomId && (
        <SearchDialog
          roomId={roomId}
          trigger={
            <Button size="sm">
              <Plus className="max-sm:hidden" />
              {t("GuestRoom.btn_add_song")}
            </Button>
          }
        />
      )}
    </header>
  );
}
