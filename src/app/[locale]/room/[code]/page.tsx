"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { SearchDialog } from "@/components/SearchDialog";
import { useQueryClient } from "@tanstack/react-query"; // Keep useQueryClient
import { useRoomQuery, usePlaylistQuery } from "@/queries";
import { Music, Plus, RefreshCw } from "lucide-react";
import { Vinyl } from "@/components/brand/Vinyl";
import { Waveform } from "@/components/brand/Waveform";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { RoomHeader } from "@/components/RoomHeader";
import { StageLabel, RoomDeck, EmptyQueue } from "@/components/RoomStage";
import { motion, AnimatePresence } from "framer-motion";

export default function GuestRoom({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const [code, setCode] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const [playIndex, setPlayIndex] = useState(0);
  // 구독 재등록 트리거: 증가시키면 useEffect 재실행 → 채널 cleanup + 재구독
  const [subscriptionKey, setSubscriptionKey] = useState(0);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const t = useTranslations("GuestRoom");

  useEffect(() => {
    params.then((p) => setCode(p.code.toUpperCase()));
  }, [params]);

  // 1. 방 ID 및 play_index 가져오기
  const {
    data: roomData,
    isLoading: isRoomLoading,
    error: roomError,
  } = useRoomQuery(code);

  useEffect(() => {
    if (roomError) {
      notFound();
    }
  }, [roomError]);

  const roomId = roomData?.id;

  // DB의 play_index로 초기값 동기화
  useEffect(() => {
    if (roomData?.play_index !== undefined) {
      setPlayIndex(roomData.play_index);
    }
  }, [roomData]);

  // 2. 전체 재생목록 가져오기 (played_at 필터 없이 전체 목록 유지)
  const { data: playlist = [], isLoading: isPlaylistLoading } =
    usePlaylistQuery(roomId);

  // play_index 기반으로 현재곡 / 큐 계산
  const safeIndex =
    playlist.length > 0 ? Math.min(playIndex, playlist.length - 1) : 0;
  const currentSong = playlist.length > 0 ? playlist[safeIndex] : null;
  // 현재곡 이후 부터 순환하여 보여주는 대기열
  const queue =
    playlist.length > 1
      ? [...playlist.slice(safeIndex + 1), ...playlist.slice(0, safeIndex)]
      : [];

  // playlist 변경 실시간 구독
  useEffect(() => {
    if (!roomId) return;

    // subscriptionKey가 바뀔 때마다 채널을 새로 등록 (재연결 시 사용)
    const playlistChannel = supabase
      .channel(`playlist_room_${roomId}_${subscriptionKey}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "playlist",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          console.log("Realtime change:", payload);
          queryClient.invalidateQueries({ queryKey: ["playlist", roomId] });
        },
      )
      .subscribe();

    // rooms 테이블의 play_index 변경 실시간 구독
    const roomChannel = supabase
      .channel(`room_play_index_${roomId}_${subscriptionKey}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "rooms",
          filter: `id=eq.${roomId}`,
        },
        (payload) => {
          const newPlayIndex = payload.new.play_index;
          if (typeof newPlayIndex === "number") {
            setPlayIndex(newPlayIndex);
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(playlistChannel);
      supabase.removeChannel(roomChannel);
    };
  }, [roomId, queryClient, subscriptionKey]);

  // 수동 재연결: 최신 데이터 fetch + 구독 채널 재등록
  const handleReconnect = async () => {
    setIsReconnecting(true);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["room", code] }),
      queryClient.invalidateQueries({ queryKey: ["playlist", roomId] }),
    ]);
    setSubscriptionKey((k) => k + 1);
    setIsReconnecting(false);
  };

  if (isRoomLoading || !code) {
    return (
      <div
        className="flex h-dvh flex-col items-center justify-center gap-4 text-muted-foreground"
        role="status"
      >
        <Vinyl spinning className="size-14" />
        {t("loading_room")}
      </div>
    );
  }

  return (
    <div className="listening-room">
      <RoomHeader code={code} roomId={roomId} />
      <main className="room-layout">
        <motion.section
          className="room-stage"
          aria-labelledby="now-playing-heading"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <h2 id="now-playing-heading" className="sr-only">
            {t("now_playing")}
          </h2>

          <StageLabel active={!!currentSong} />
          <div>
            <AnimatePresence mode="wait" initial={false}>
              {isPlaylistLoading ? (
                <motion.div
                  key="loading"
                  role="status"
                  className="flex items-center gap-4 p-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <span className="aspect-video w-32 shrink-0 animate-pulse rounded-md bg-muted sm:w-44" />
                  <span className="flex-1 space-y-2.5">
                    <span className="block h-3 w-16 animate-pulse rounded-xs bg-muted" />
                    <span className="block h-4 w-4/5 animate-pulse rounded-xs bg-muted" />
                    <span className="sr-only">{t("loading_song")}</span>
                  </span>
                </motion.div>
              ) : currentSong ? (
                <motion.div
                  key={currentSong.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                >
                  <RoomDeck spinning>
                    <div className="guest-track">
                      <div className="relative aspect-video w-20 shrink-0 overflow-hidden rounded-md bg-muted sm:w-32">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={currentSong.thumbnail_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <p className="flex items-center gap-2 text-xs font-semibold text-primary">
                          <Waveform active className="h-3" />
                          {t("playing_badge")}
                        </p>
                        <h3
                          className="line-clamp-3 text-base leading-snug font-bold break-words sm:text-lg"
                          dangerouslySetInnerHTML={{
                            __html: currentSong.title,
                          }}
                        />
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Music className="size-3.5 shrink-0" />
                          {t("youtube_audio")}
                        </p>
                      </div>
                    </div>
                  </RoomDeck>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"

                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <RoomDeck>
                    <h2>{t("no_song")}</h2>
                    <SearchDialog
                      roomId={roomId!}
                      trigger={
                        <Button className="mt-4" variant="outline" size="lg">
                          <Plus />
                          {t("first_to_add")}
                        </Button>
                      }
                    />
                  </RoomDeck>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>

        {/* 다음 대기열 */}
        <motion.section
          aria-labelledby="queue-heading"
          className="room-side"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
        >
          <div className="track-heading">
            <h2 id="queue-heading" className="font-bold">
              {t("up_next")}
            </h2>
            <span className="tabular rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
              {queue.length}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              className="ml-auto"
              onClick={handleReconnect}
              disabled={isReconnecting}
              aria-label={t("btn_reconnect")}
              title={t("btn_reconnect")}
            >
              <RefreshCw className={isReconnecting ? "animate-spin" : ""} />
            </Button>
          </div>

          <div className="tracks">
            <AnimatePresence mode="wait" initial={false}>
              {isPlaylistLoading ? (
                <motion.p
                  key="loading-queue"
                  role="status"
                  className="py-12 text-center text-sm text-muted-foreground"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {t("loading_queue")}
                </motion.p>
              ) : queue.length === 0 ? (
                <motion.div
                  key="empty-queue"

                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <EmptyQueue message={t("empty_queue")} />
                </motion.div>
              ) : (
                <motion.ol
                  key="queue-list"
                  className="divide-y divide-border-subtle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {queue.map((song, index) => (
                    <motion.li
                      key={song.id}
                      className="flex items-center gap-3 px-3 py-2.5 sm:px-4"
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.25,
                        delay: Math.min(index, 10) * 0.03,
                        ease: "easeOut",
                      }}
                    >
                      <span className="tabular w-5 shrink-0 text-center text-xs font-semibold text-muted-foreground">
                        {index + 1}
                      </span>
                      <div className="aspect-video w-(--comp-thumb-w) shrink-0 overflow-hidden rounded-sm bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={song.thumbnail_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className="line-clamp-2 text-sm leading-snug font-medium break-words"
                          dangerouslySetInnerHTML={{ __html: song.title }}
                        />
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {t("in_queue", { number: index + 1 })}
                        </p>
                      </div>
                    </motion.li>
                  ))}
                </motion.ol>
              )}
            </AnimatePresence>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
