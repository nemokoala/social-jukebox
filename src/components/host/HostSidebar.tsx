"use client";

import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { PlaylistSong } from "../../types/types";
import { EmptyQueue } from "@/components/RoomStage";
import { Button } from "@/components/ui/button";
import { Waveform } from "@/components/brand/Waveform";
import { cn } from "@/lib/utils";
import { RefreshCw, Link2, QrCode, Check, ListMusic } from "lucide-react";

interface HostSidebarProps {
  code: string | null;
  playlist: PlaylistSong[];
  currentSong: PlaylistSong | null;
  /** 플레이어가 실제로 재생 중인지(일시정지·종료면 false) */
  isPlaying: boolean;
  showShare: boolean;
  setShowShare: React.Dispatch<React.SetStateAction<boolean>>;
  handleReconnect: () => void;
  isReconnecting: boolean;
  roomUrl: string;
  urlCopied: boolean;
  copyRoomUrl: () => void;
  handlePlaySong: (song: PlaylistSong, index: number) => void;
}

export function HostSidebar({
  code,
  playlist,
  currentSong,
  isPlaying,
  showShare,
  setShowShare,
  handleReconnect,
  isReconnecting,
  roomUrl,
  urlCopied,
  copyRoomUrl,
  handlePlaySong,
}: HostSidebarProps) {
  const t = useTranslations("HostRoom");
  const tCommon = useTranslations("Common");

  return (
    <motion.aside
      aria-labelledby="host-queue-heading"
      className="room-side"
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
    >
      <div className="track-heading">
        <ListMusic className="size-4 text-primary" />
        <h2 id="host-queue-heading" className="font-bold">
          {t("up_next")}
        </h2>
        <span className="tabular rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
          {t("songs_count", { count: playlist.length })}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant={showShare ? "soft" : "ghost"}
            size="icon-sm"
            onClick={() => setShowShare((v) => !v)}
            aria-label={t("btn_share")}
            aria-expanded={showShare}
            aria-controls="host-share-panel"
            title={t("btn_share")}
          >
            <QrCode />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleReconnect}
            disabled={isReconnecting}
            aria-label={t("btn_reconnect")}
            title={t("btn_reconnect")}
          >
            <RefreshCw className={isReconnecting ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {showShare && (
          <motion.section
            key="share-panel"
            id="host-share-panel"
            aria-label={t("share_title")}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="invite-wrap"
          >
            <div className="invite">
              <div className="invite-info">
                <p>{t("share_code_label")}</p>
                <strong>{code}</strong>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyRoomUrl}
                  aria-label={t("btn_copy_link")}
                >
                  {urlCopied ? <Check /> : <Link2 />}
                  <span aria-live="polite">
                    {urlCopied ? tCommon("copied") : t("btn_copy_link")}
                  </span>
                </Button>
              </div>
              <div className="invite-qr">
                <QRCodeSVG
                  value={roomUrl}
                  size={108}
                  bgColor="#ffffff"
                  fgColor="#191713"
                  level="M"
                  title={t("share_hint")}
                />
              </div>
            </div>
            <p className="invite-hint">{t("share_hint")}</p>
          </motion.section>
        )}
      </AnimatePresence>

      <div className="tracks">
        {playlist.length === 0 ? (
          <EmptyQueue message={t("queue_empty")} />
        ) : (
          <ol className="space-y-0.5 p-2 md:p-3">
            <AnimatePresence initial={false}>
              {playlist.map((song, index) => {
                const isCurrent = currentSong?.id === song.id;

                return (
                  <motion.li
                    key={song.id}
                    layout
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                  >
                    {/* eslint-disable-next-line no-restricted-syntax -- 대기열 한 줄 전체가 재생 동작이다. Button 모양과 다르다. */}
                    <button
                      type="button"
                      onClick={() => handlePlaySong(song, index)}
                      aria-current={isCurrent ? "true" : undefined}
                      className={cn(
                        "group flex min-h-14 w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors duration-(--sys-motion-fast) outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isCurrent
                          ? "cursor-default bg-primary-soft text-primary-soft-foreground"
                          : "cursor-pointer hover:bg-accent",
                      )}
                    >
                      <span
                        className={cn(
                          "tabular flex w-5 shrink-0 justify-center text-xs font-semibold",
                          isCurrent ? "text-primary" : "text-muted-foreground",
                        )}
                      >
                        {isCurrent ? (
                          <Waveform
                            active={isPlaying}
                            bars={3}
                            className="h-3.5"
                          />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span className="aspect-video w-16 shrink-0 overflow-hidden rounded-sm bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={song.thumbnail_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span
                          className={cn(
                            "line-clamp-2 text-sm leading-snug font-medium break-words",
                            !isCurrent && "text-foreground",
                          )}
                          dangerouslySetInnerHTML={{ __html: song.title }}
                        />
                        {isCurrent && (
                          <span className="mt-0.5 text-xs font-semibold text-primary">
                            {t("now_playing")}
                          </span>
                        )}
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ol>
        )}
      </div>
    </motion.aside>
  );
}
