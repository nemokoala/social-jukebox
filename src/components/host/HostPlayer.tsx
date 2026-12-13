"use client";

import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import YouTube, { YouTubeEvent, YouTubeProps } from "react-youtube";
import { RoomDeck, StageLabel } from "@/components/RoomStage";

import { Button } from "@/components/ui/button";
import { Info, X } from "lucide-react";
import { Turntable } from "@/components/brand/Turntable";
import { Waveform } from "@/components/brand/Waveform";
import { PlaylistSong } from "../../types/types";

interface HostPlayerProps {
  currentSong: PlaylistSong | null;
  /** 플레이어가 실제로 재생 중인지(일시정지·종료면 false) */
  isPlaying: boolean;
  showAlert: boolean;
  setShowAlert: (v: boolean) => void;
  opts: YouTubeProps["opts"];
  handleReady: (event: YouTubeEvent) => void;
  handleStateChange: (event: YouTubeEvent) => void;
}

export function HostPlayer({
  currentSong,
  isPlaying,
  showAlert,
  setShowAlert,
  opts,
  handleReady,
  handleStateChange,
}: HostPlayerProps) {
  const t = useTranslations("HostRoom");

  return (
    <main className="room-stage">
      <StageLabel active={!!currentSong} />
      <AnimatePresence>
        {showAlert && (
          <motion.div
            className="order-last"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <div className="room-notice">
              <Info size={16} />
              <span>{t("warning_autoplay_description")}</span>
              <Button
                variant="ghost"
                size="icon-sm"

                onClick={() => setShowAlert(false)}
                aria-label={t("btn_close_alert")}
              >
                <X />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <section
        aria-label={t("now_playing")}
        className={currentSong ? "room-video" : ""}
      >
        <AnimatePresence mode="wait">
          {!currentSong ? (
            <motion.div
              key="no-song"

              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <RoomDeck>
                <h2>{t("waiting_title")}</h2>
                <p>{t("waiting_subtitle")}</p>
              </RoomDeck>
            </motion.div>
          ) : (
            <motion.div
              key={currentSong.video_id}
              className="relative aspect-video overflow-hidden bg-stage"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <YouTube
                videoId={currentSong.video_id}
                opts={opts}
                onReady={handleReady}
                onStateChange={handleStateChange}
                className="pointer-events-auto absolute inset-0 z-10 h-full w-full"
                iframeClassName="w-full h-full border-0 absolute top-0 left-0"
              />
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {currentSong && (
            <motion.div
              className="border-t border-border"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
            >
              <div className="flex items-center gap-3 p-3 md:gap-4 md:px-5 md:py-4">
                <div className="w-16 shrink-0 md:w-24">
                  <Turntable spinning={isPlaying} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-xs font-semibold text-primary">
                    <Waveform active={isPlaying} className="h-3" />
                    {t("now_playing")}
                  </p>
                  <h3
                    className="mt-0.5 line-clamp-1 text-sm font-semibold break-all md:line-clamp-2 md:text-lg md:break-words"
                    dangerouslySetInnerHTML={{
                      __html: currentSong.title,
                    }}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </main>
  );
}
