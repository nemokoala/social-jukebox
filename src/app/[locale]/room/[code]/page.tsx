"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { SearchDialog } from "@/components/SearchDialog";
import { useQueryClient } from "@tanstack/react-query"; // Keep useQueryClient
import { useRoomQuery, usePlaylistQuery } from "@/queries";
import { PlaylistSong } from "@/types/types";
import { Music, Plus, RefreshCw } from "lucide-react";
import { Vinyl } from "@/components/brand/Vinyl";
import { Waveform } from "@/components/brand/Waveform";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { RoomHeader } from "@/components/RoomHeader";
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

  const addSongLabel = t("btn_add_song");

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <RoomHeader
        title={t("header_title")}
        code={code || ""}
        subtitle={t("header_code")}
        rightElement={
          <SearchDialog
            roomId={roomId!}
            trigger={
              <Button size="sm" className="max-sm:hidden">
                <Plus />
                {addSongLabel}
              </Button>
            }
          />
        }
      />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 pt-5 pb-28 sm:px-6 sm:pb-10">
        {/* 지금 재생 중 */}
        <motion.section
          aria-labelledby="now-playing-heading"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <h2
            id="now-playing-heading"
            className="mb-3 text-sm font-semibold text-muted-foreground"
          >
            {t("now_playing")}
          </h2>

          <div className="relative min-h-36 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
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
                  className="flex items-center gap-4 p-4"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                >
                  <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-md bg-muted sm:w-44">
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
                      dangerouslySetInnerHTML={{ __html: currentSong.title }}
                    />
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Music className="size-3.5 shrink-0" />
                      {t("youtube_audio")}
                    </p>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  className="flex flex-col items-center justify-center gap-3 px-6 py-7 text-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Vinyl className="size-12" />
                  <p className="font-medium break-keep text-muted-foreground">
                    {t("no_song")}
                  </p>
                  <SearchDialog
                    roomId={roomId!}
                    trigger={
                      <Button variant="soft" size="sm">
                        <Plus />
                        {t("first_to_add")}
                      </Button>
                    }
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>

        {/* 다음 대기열 */}
        <motion.section
          aria-labelledby="queue-heading"
          className="flex flex-1 flex-col"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
        >
          <div className="mb-3 flex items-center gap-2">
            <h2
              id="queue-heading"
              className="text-sm font-semibold text-muted-foreground"
            >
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

          <div className="overflow-hidden rounded-xl border border-border bg-card">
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
                  className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Waveform bars={7} className="h-6 text-border-strong" />
                  <p
                    className="text-sm break-keep text-muted-foreground"
                    dangerouslySetInnerHTML={{ __html: t.raw("empty_queue") }}
                  />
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

      {/* 모바일: 엄지가 닿는 자리의 곡 추가 버튼 */}
      <div className="fixed right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 sm:hidden">
        <SearchDialog
          roomId={roomId!}
          trigger={
            <Button
              aria-label={addSongLabel}
              className="size-(--comp-fab-size) rounded-full p-0 shadow-lg [&_svg:not([class*='size-'])]:size-6"
            >
              <Plus />
            </Button>
          }
        />
      </div>
    </div>
  );
}
