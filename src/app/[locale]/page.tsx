"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader2, Speaker } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { TutorialModal } from "@/components/TutorialModal";
import { Vinyl, Wordmark } from "@/components/brand/Vinyl";
import { Waveform } from "@/components/brand/Waveform";

export default function Home() {
  const t = useTranslations("Index");
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const [errorText, setErrorText] = useState("");

  const generateRoomCode = () => {
    const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    let result = "";
    for (let i = 0; i < 4; i++) {
      result += characters.charAt(
        Math.floor(Math.random() * characters.length),
      );
    }
    return result;
  };

  const handleCreateRoom = async () => {
    setIsCreating(true);
    setErrorText("");
    const newCode = generateRoomCode();

    try {
      const { error } = await supabase
        .from("rooms")
        .insert([{ code: newCode }]);

      if (error) throw error;

      router.push(`/room/${newCode}/host`);
    } catch (error) {
      console.error("Error creating room:", error);
      setErrorText(t("create_error"));
      setIsCreating(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCode || roomCode.length !== 4) return;

    setIsJoining(true);
    setErrorText("");

    const upperCode = roomCode.toUpperCase();

    try {
      const { data, error } = await supabase
        .from("rooms")
        .select("code")
        .eq("code", upperCode)
        .eq("is_active", true)
        .single();

      if (error || !data) {
        throw new Error("Room not found or inactive.");
      }

      router.push(`/room/${upperCode}`);
    } catch (error) {
      console.error("Error joining room:", error);
      setErrorText(t("join_error_not_found"));
      setIsJoining(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-(--comp-header-h) w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <Wordmark className="text-lg" />
        <TutorialModal />
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 content-center gap-8 px-4 pt-4 pb-12 sm:px-6 md:grid-cols-[1.15fr_1fr] md:gap-14 md:pb-20">
        <section className="flex flex-col justify-center gap-5">
          <p className="flex items-center gap-2.5 text-sm font-semibold text-primary">
            <Waveform className="h-3.5" />
            {t("tagline")}
          </p>
          {/* eslint-disable-next-line no-restricted-syntax -- 규칙 도입 전부터 있던 임의 값. 화면을 다시 디자인할 때 토큰으로 옮긴다. */}
          <h1 className="text-[2.5rem] leading-[1.08] font-extrabold tracking-tight text-balance break-keep sm:text-6xl">
            {t("description")}
          </h1>
          {/* 데스크톱 장식: 레코드 한 장과 파형. 동작은 재생 화면에만 둔다. */}
          <div
            className="mt-6 hidden items-center gap-6 md:flex"
            aria-hidden="true"
          >
            <Vinyl className="size-(--comp-record-size-lg)" />
            <Waveform bars={10} className="h-24 gap-1.5 text-border-strong [&>span]:w-2" />
          </div>
        </section>

        <section className="flex flex-col gap-4" aria-label={t("title")}>
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">{t("join_title")}</CardTitle>
              <CardDescription>{t("join_description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleJoinRoom}
                className="flex flex-col gap-3 sm:flex-row"
              >
                <label htmlFor="room-code" className="sr-only">
                  {t("join_code_label")}
                </label>
                <Input
                  id="room-code"
                  placeholder={t("join_placeholder")}
                  // eslint-disable-next-line no-restricted-syntax -- 규칙 도입 전부터 있던 임의 값. 화면을 다시 디자인할 때 토큰으로 옮긴다.
                  className="tabular h-(--comp-control-h-lg) text-center sm:flex-1 font-mono text-xl font-bold tracking-[0.4em] uppercase placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:tracking-normal"
                  maxLength={4}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  enterKeyHint="go"
                  aria-describedby={
                    errorText ? "room-code-error room-code-hint" : "room-code-hint"
                  }
                  aria-invalid={errorText ? true : undefined}
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  disabled={isJoining || isCreating}
                />
                <Button
                  type="submit"
                  size="lg"
                  disabled={isJoining || isCreating || roomCode.length !== 4}
                  className="sm:min-w-28"
                >
                  {isJoining && <Loader2 className="animate-spin" />}
                  {isJoining ? t("join_loading") : t("join_button")}
                </Button>
              </form>
              {errorText && (
                <p
                  id="room-code-error"
                  role="alert"
                  className="mt-3 rounded-md bg-destructive-soft px-3.5 py-2.5 text-sm font-medium text-destructive"
                >
                  {errorText}
                </p>
              )}
              <p
                id="room-code-hint"
                className="mt-2.5 text-xs text-muted-foreground"
              >
                {t("join_hint")}
              </p>
            </CardContent>
          </Card>

          <div className="flex items-center gap-3 text-xs font-medium text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {t("or")}
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="flex flex-col gap-4 rounded-xl border border-dashed border-border-strong p-(--comp-panel-padding) sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary-soft-foreground">
                <Speaker className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="font-bold">{t("create_title")}</h2>
                <p className="text-sm text-muted-foreground">
                  {t("create_description")}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={handleCreateRoom}
              disabled={isCreating || isJoining}
              className="sm:shrink-0"
            >
              {isCreating && <Loader2 className="animate-spin" />}
              {isCreating ? t("create_loading") : t("create_button")}
            </Button>
          </div>

        </section>
      </main>
    </div>
  );
}
