"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Plus } from "lucide-react";
import { getYouTubeVideoByUrl, YouTubeVideo } from "@/app/actions/youtube";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

interface LinkTabProps {
  roomId: string;
  onSuccess: () => void;
}

export function LinkTab({ roomId, onSuccess }: LinkTabProps) {
  const t = useTranslations("AddSong");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkPreview, setLinkPreview] = useState<YouTubeVideo | null>(null);
  const [isFetchingLink, startLinkTransition] = useTransition();
  const [isAddingLink, setIsAddingLink] = useState(false);

  const handleFetchLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkUrl.trim()) return;

    setLinkPreview(null);
    startLinkTransition(async () => {
      const video = await getYouTubeVideoByUrl(linkUrl);
      if (!video) {
        toast.error(t("link_invalid"));
        return;
      }
      setLinkPreview(video);
    });
  };

  const handleAddLinkVideo = async () => {
    if (!linkPreview) return;
    setIsAddingLink(true);
    try {
      const { error } = await supabase.from("playlist").insert([
        {
          room_id: roomId,
          video_id: linkPreview.id,
          title: linkPreview.title,
          thumbnail_url: linkPreview.thumbnail,
        },
      ]);

      if (error) throw error;

      toast.success(t("toast_added"), {
        position: "bottom-center",
        duration: 1800,
      });
      onSuccess();
    } catch (error) {
      console.error("Error adding video:", error);
      toast.error(t("toast_failed"));
    } finally {
      setIsAddingLink(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <form onSubmit={handleFetchLink} className="flex gap-2">
          <label htmlFor="song-link" className="sr-only">
            {t("link_label")}
          </label>
          <Input
            id="song-link"
            type="text"
            inputMode="url"
            enterKeyHint="go"
            placeholder={t("link_placeholder")}
            aria-describedby="song-link-hint"
            readOnly={isFetchingLink || isAddingLink}
            value={linkUrl}
            onChange={(e) => {
              setLinkUrl(e.target.value);
              setLinkPreview(null);
            }}
          />
          <Button
            type="submit"
            aria-label={t("link_check")}
            variant="secondary"
            disabled={isAddingLink || isFetchingLink || !linkUrl.trim()}
            className="min-w-16"
          >
            {isFetchingLink ? (
              <Loader2 className="animate-spin" aria-label={t("link_check")} />
            ) : (
              t("link_check")
            )}
          </Button>
        </form>
        <p
          id="song-link-hint"
          className="mt-2 text-xs break-keep text-muted-foreground"
        >
          {t("link_supported")}
        </p>
      </div>

      {/* 미리보기 */}
      {linkPreview && (
        <div className="link-preview flex items-center gap-3">
          <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-sm bg-accent">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={linkPreview.thumbnail}
              alt=""
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm leading-snug font-medium break-words">
              {linkPreview.title}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {linkPreview.channelTitle}
            </p>
          </div>
        </div>
      )}

      {linkPreview && (
        <Button
          size="lg"
          onClick={handleAddLinkVideo}
          disabled={isAddingLink}
          className="link-add w-full"
        >
          {isAddingLink ? <Loader2 className="animate-spin" /> : <Plus />}
          {t("link_add")}
        </Button>
      )}

      {!linkPreview && !isFetchingLink && (
        <p className="picker-empty">
          <span className="record-sleeve" aria-hidden="true">
            <i />
          </span>
          {t("link_empty")}
        </p>
      )}
    </div>
  );
}
