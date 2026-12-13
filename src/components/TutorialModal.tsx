import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Headphones, Info, Speaker, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { Vinyl } from "@/components/brand/Vinyl";

const STEPS = [
  { icon: Speaker, title: "host_title", desc: "host_desc" },
  { icon: Users, title: "guest_title", desc: "guest_desc" },
  { icon: Headphones, title: "listen_title", desc: "listen_desc" },
] as const;

export function TutorialModal() {
  const t = useTranslations("TutorialModal");
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Info />
          {t("btn_text")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto sm:max-w-md">
        <DialogHeader className="items-center gap-3 text-center sm:text-center">
          <Vinyl className="size-12" />
          <DialogTitle className="text-2xl">{t("title")}</DialogTitle>
          <DialogDescription
            className="text-base break-keep text-muted-foreground"
            dangerouslySetInnerHTML={{ __html: t.raw("description") }}
          />
        </DialogHeader>

        <ol className="flex flex-col gap-2">
          {STEPS.map(({ icon: Icon, title, desc }, index) => (
            <li
              key={title}
              className="flex items-start gap-3.5 rounded-lg bg-muted p-4"
            >
              <span className="relative flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary-soft-foreground">
                <Icon className="size-4" />
                {/* eslint-disable-next-line no-restricted-syntax -- 규칙 도입 전부터 있던 임의 값. 화면을 다시 디자인할 때 토큰으로 옮긴다. */}
                <span className="tabular absolute -top-1.5 -left-1.5 flex size-4.5 items-center justify-center rounded-full bg-primary text-[0.625rem] font-bold text-primary-foreground">
                  {index + 1}
                </span>
              </span>
              <div className="min-w-0">
                <h3 className="mb-1 font-semibold">{t(title)}</h3>
                <p
                  className="text-sm leading-relaxed break-keep text-muted-foreground [&_strong]:font-semibold [&_strong]:text-foreground"
                  dangerouslySetInnerHTML={{ __html: t.raw(desc) }}
                />
              </div>
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  );
}
