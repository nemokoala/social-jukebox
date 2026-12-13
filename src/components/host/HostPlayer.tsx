"use client";

import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import YouTube, { YouTubeEvent, YouTubeProps } from "react-youtube";
import { RoomHeader } from "@/components/RoomHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Info, X } from "lucide-react";
import { Vinyl } from "@/components/brand/Vinyl";
import { Waveform } from "@/components/brand/Waveform";
import { PlaylistSong } from "../../types/types";

interface HostPlayerProps {
  code: string | null;
  currentSong: PlaylistSong | null;
  /** 플레이어가 실제로 재생 중인지(일시정지·종료면 false) */
  isPlaying: boolean;
  showAlert: boolean;
  setShowAlert: (v: boolean) => void;
  opts: YouTubeProps["opts"];
  handleReady: (event: YouTubeEvent) => void;
  handleStateChange: (event: YouTubeEvent) => void;
  copyRoomCode: () => void;
}

export function HostPlayer({
  code,
  currentSong,
  isPlaying,
  showAlert,
  setShowAlert,
  opts,
  handleReady,
  handleStateChange,
  copyRoomCode,
}: HostPlayerProps) {
  const t = useTranslations("HostRoom");

  return (
    <div className="relative z-10 flex shrink-0 flex-col md:min-h-0 md:flex-1 md:overflow-hidden">
      <RoomHeader
        title={t("header_title")}
        code={code || ""}
        subtitle={t("header_subtitle")}
        isHost
        onCopy={copyRoomCode}
      />

      <main className="flex flex-col p-3 sm:p-5 md:flex-1 md:justify-center md:overflow-auto md:p-8">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 md:gap-5">
          <AnimatePresence>
            {showAlert && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
              >
                <Alert className="pr-12">
                  <Info className="text-primary" />
                  <AlertTitle className="font-semibold">
                    {t("warning_autoplay_title")}
                  </AlertTitle>
                  <AlertDescription className="break-keep">
                    {t("warning_autoplay_description")}
                  </AlertDescription>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="absolute top-1.5 right-1.5"
                    onClick={() => setShowAlert(false)}
                    aria-label={t("btn_close_alert")}
                  >
                    <X />
                  </Button>
                </Alert>
              </motion.div>
            )}
          </AnimatePresence>

          <section
            aria-label={t("now_playing")}
            className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
          >
            <div className="relative aspect-video overflow-hidden bg-stage text-stage-foreground">
              <AnimatePresence mode="wait">
                {!currentSong ? (
                  <motion.div
                    key="no-song"
                    className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center md:gap-3"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4 }}
                  >
                    <Vinyl className="mb-1 size-16 md:mb-3 md:size-28" />
                    <p className="text-base font-semibold md:text-xl">
                      {t("waiting_title")}
                    </p>
                    <p className="text-xs text-stage-muted md:text-sm">
                      {t("waiting_subtitle")}
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key={currentSong.video_id}
                    className="absolute inset-0 h-full w-full"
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
            </div>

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
                    <Vinyl spinning={isPlaying} className="size-10 md:size-12" />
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
        </div>
      </main>
    </div>
  );
}
