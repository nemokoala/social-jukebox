"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Link, Plus } from "lucide-react";
import { SearchTab } from "@/components/SearchTab";
import { JukeIcon } from "./brand/Icons";
import "./analog-dialog.css";
import "./song-picker.css";
import { LinkTab } from "@/components/LinkTab";

interface SearchDialogProps {
  roomId: string;
  trigger?: React.ReactNode;
}

export function SearchDialog({ roomId, trigger }: SearchDialogProps) {
  const t = useTranslations("AddSong");
  const [open, setOpen] = useState(false);

  /**
   * 다이얼로그가 닫힐 때 key를 교체해 탭 컴포넌트를 리마운트 → state 초기화
   */
  const [tabKey, setTabKey] = useState(0);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setTabKey((k) => k + 1);
    }
  };

  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;
    const fit = () => {
      panel.current?.style.setProperty(
        "--visible-height",
        viewport.height + "px",
      );
      panel.current?.style.setProperty(
        "--visible-top",
        viewport.offsetTop + "px",
      );
    };
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
    };
  }, [open]);

  const handleSuccess = () => handleOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ? (
          trigger
        ) : (
          <Button size="lg" className="w-full">
            <Plus />
            {t("default_trigger")}
          </Button>
        )}
      </DialogTrigger>

      {/* 모바일에서는 위쪽에 붙여 키보드가 올라와도 입력칸과 결과가 가려지지 않게 한다. */}
      <DialogContent
        ref={panel}
        className="analog-dialog song-picker flex flex-col"
      >
        <DialogHeader className="text-left">
          <div className="dialog-scale" aria-hidden="true">
            <JukeIcon name="wave" /> SIDE B <i />
          </div>
          <DialogTitle>{t("dialog_title")}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("dialog_description")}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="search" className="flex min-h-0 flex-1 flex-col">
          <TabsList className="w-full">
            <TabsTrigger value="search" className="flex-1">
              <Search />
              {t("tab_search")}
            </TabsTrigger>
            <TabsTrigger value="link" className="flex-1">
              <Link />
              {t("tab_link")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="search" className="flex min-h-0 flex-col">
            <SearchTab
              key={`search-${tabKey}`}
              roomId={roomId}
              onSuccess={handleSuccess}
            />
          </TabsContent>

          <TabsContent value="link" className="min-h-0 overflow-y-auto">
            <LinkTab
              key={`link-${tabKey}`}
              roomId={roomId}
              onSuccess={handleSuccess}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
