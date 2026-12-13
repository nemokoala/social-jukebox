"use client";

import { useId, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Loader2, Plus } from "lucide-react";
import { searchYouTubeVideos, YouTubeVideo } from "@/app/actions/youtube";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

interface SearchTabProps {
  roomId: string;
  onSuccess: () => void;
}

export function SearchTab({ roomId, onSuccess }: SearchTabProps) {
  const t = useTranslations("AddSong");
  const titleId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<YouTubeVideo[]>([]);
  const [submitted, setSubmitted] = useState("");
  const [isPending, startTransition] = useTransition();
  const [isAddingId, setIsAddingId] = useState<string | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPending || !query.trim()) return;

    startTransition(async () => {
      const videos = await searchYouTubeVideos(query);
      setSubmitted(query.trim());
      setResults(videos);
    });
  };

  const handleAddVideo = async (video: YouTubeVideo) => {
    setIsAddingId(video.id);
    try {
      const { error } = await supabase.from("playlist").insert([
        {
          room_id: roomId,
          video_id: video.id,
          title: video.title,
          thumbnail_url: video.thumbnail,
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
      setIsAddingId(null);
    }
  };

  return (
    <>
      <form onSubmit={handleSearch} role="search" className="flex gap-2">
        <label htmlFor="song-search" className="sr-only">
          {t("search_label")}
        </label>
        <Input
          id="song-search"
          type="search"
          enterKeyHint="search"
          placeholder={t("search_placeholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button type="submit" disabled={isPending || !query.trim()}>
          {isPending ? (
            <Loader2 className="animate-spin" />
          ) : (
            <Search className="max-sm:hidden" />
          )}
          {t("search_button")}
        </Button>
      </form>

      <div
        className="picker-results min-h-0 overflow-y-auto"
        aria-live="polite"
        aria-busy={isPending}
      >
        {results.length === 0 && !isPending && (
          <p className="picker-empty">
            <span className="record-sleeve" aria-hidden="true">
              <i />
            </span>
            {submitted && submitted === query.trim()
              ? t("no_results")
              : t("search_hint")}
          </p>
        )}

        {isPending && (
          <ul className="space-y-1" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex items-center gap-3 p-2">
                <span className="h-12 w-(--comp-thumb-w) shrink-0 animate-pulse rounded-sm bg-muted" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3 w-4/5 animate-pulse rounded-xs bg-muted" />
                  <span className="block h-3 w-1/3 animate-pulse rounded-xs bg-muted" />
                </span>
              </li>
            ))}
          </ul>
        )}

        <ul className="space-y-1">
          {!isPending &&
            results.map((video) => (
              <li
                key={video.id}
                className="flex items-center gap-3 rounded-md p-2 transition-colors hover:bg-accent"
              >
                <div className="relative h-12 w-(--comp-thumb-w) shrink-0 overflow-hidden rounded-sm bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={video.thumbnail}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className="line-clamp-2 text-sm leading-snug font-medium break-words"
                    id={titleId + video.id}
                    dangerouslySetInnerHTML={{ __html: video.title }}
                  />
                  <p className="truncate text-xs text-muted-foreground">
                    {video.channelTitle}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="soft"
                  onClick={() => handleAddVideo(video)}
                  disabled={isAddingId !== null}
                  aria-describedby={titleId + video.id}
                >
                  {isAddingId === video.id ? (
                    <>
                      <Loader2 className="animate-spin" />
                      <span className="sr-only">{t("adding")}</span>
                    </>
                  ) : (
                    <>
                      <Plus />
                      <span className="max-sm:sr-only">{t("add")}</span>
                    </>
                  )}
                </Button>
              </li>
            ))}
        </ul>
      </div>
    </>
  );
}
