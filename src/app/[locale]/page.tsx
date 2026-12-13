"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { TutorialModal } from "@/components/TutorialModal";
import { Wordmark } from "@/components/brand/Vinyl";
import { VolumeDial } from "@/components/brand/VolumeDial";
import { Turntable } from "@/components/brand/Turntable";
import { JukeIcon } from "@/components/brand/Icons";
import "./studio.css";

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

  const player = useRef<HTMLAudioElement>(null);
  const [volume, setVolume] = useState(65);
  const needsGain = useRef(false);
  const fallback = useRef<{ context: AudioContext; node: GainNode } | null>(
    null,
  );
  const [playing, setPlaying] = useState(false);
  const [audioError, setAudioError] = useState(false);

  useEffect(() => {
    const audio = player.current;
    if (!audio) return;
    audio.volume = 0.5;
    needsGain.current = audio.volume !== 0.5;
    const stop = () => {
      audio.pause();
      void fallback.current?.context.suspend();
    };
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      audio.pause();
      const graph = fallback.current;
      fallback.current = null;
      if (graph) void graph.context.close();
    };
  }, []);

  useEffect(() => {
    const audio = player.current;
    if (fallback.current) {
      const { node, context } = fallback.current;
      node.gain.setTargetAtTime(volume / 100, context.currentTime, 0.01);
    } else if (audio) {
      audio.volume = volume / 100;
    }
  }, [volume]);

  const updateVolume = (value: number) => {
    setVolume(Math.min(100, Math.max(0, Math.round(value))));
  };

  const toggleJazz = async () => {
    const audio = player.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    setAudioError(false);
    if (audio.error) audio.load();
    try {
      // Some mobile browsers ignore media element volume. Route through a gain
      // node only on those devices, inside the user's play gesture.
      if (needsGain.current && !fallback.current && window.AudioContext) {
        const context = new AudioContext();
        const node = context.createGain();
        node.gain.value = volume / 100;
        context
          .createMediaElementSource(audio)
          .connect(node)
          .connect(context.destination);
        fallback.current = { context, node };
      }
      await Promise.all([fallback.current?.context.resume(), audio.play()]);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      audio.pause();
      setAudioError(true);
    }
  };
  const busy = isJoining || isCreating;

  return (
    <div className="studio">
      <header>
        <Wordmark className="text-2xl" />
        <TutorialModal />
      </header>
      <main>
        <section className="sleeve">
          <p className="edition">
            <JukeIcon name="wave" /> SOCIAL JUKEBOX
          </p>
          <h1>
            {t("description")}
            <br /> {t("headline_end")}
            <span>.</span>
          </h1>
          <p id="room-code-hint">{t("intro")}</p>
        </section>
        <div className="demo">
          <audio
            ref={player}
            src="/after-hours.mp3"
            preload="none"
            loop
            onPlay={(event) => setPlaying(!event.currentTarget.paused)}
            onPause={() => {
              setPlaying(false);
              if (player.current?.paused)
                void fallback.current?.context.suspend();
            }}
            onError={() => {
              setPlaying(false);
              setAudioError(true);
            }}
          />
          {/* eslint-disable-next-line no-restricted-syntax -- 전원 버튼의 클릭 영역은 볼륨 다이얼을 제외한 턴테이블 전체다. */}
          <button
            type="button"
            className="deck-power"
            aria-label={t("spin")}
            aria-pressed={playing}
            onClick={toggleJazz}
          >
            <span className="power-caption">
              <JukeIcon name="power" />
              {playing ? t("jazz_on") : t("jazz_off")}
            </span>
          </button>
          <Turntable
            spinning={playing}
            dial={<VolumeDial value={volume} onChange={updateVolume} />}
          />
          {audioError && (
            <p role="alert" className="text-center text-sm text-destructive">
              {t("audio_error")}
            </p>
          )}
        </div>
        <section className="actions" aria-label={t("title")}>
          <form onSubmit={handleJoinRoom}>
            <label htmlFor="room-code" className="sr-only">
              {t("join_code_label")}
            </label>
            <Input
              id="room-code"
              placeholder={t("code")}
              maxLength={4}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="go"
              aria-describedby={
                errorText ? "room-code-error room-code-hint" : "room-code-hint"
              }
              aria-invalid={!!errorText}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              disabled={busy}
            />
            <Button type="submit" disabled={busy || roomCode.length !== 4}>
              {isJoining ? t("join_loading") : t("enter")}
              {isJoining ? (
                <Loader2 className="animate-spin" />
              ) : (
                <JukeIcon name="enter" />
              )}
            </Button>
          </form>
          {errorText && (
            <p
              id="room-code-error"
              role="alert"
              className="mt-2 text-sm text-destructive"
            >
              {errorText}
            </p>
          )}
          <div className="divider">{t("or")}</div>
          <Button
            variant="outline"
            size="lg"
            className="w-full"
            onClick={handleCreateRoom}
            disabled={busy}
          >
            {isCreating ? (
              <Loader2 className="animate-spin" />
            ) : (
              <JukeIcon name="host" />
            )}
            {isCreating ? t("create_loading") : t("create_button")}
          </Button>
        </section>
      </main>
      <footer aria-hidden="true">
        <span>SIDE A</span>
        <i />
        33 ⅓ RPM <b>STEREO</b>
      </footer>
    </div>
  );
}
