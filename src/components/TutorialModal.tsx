import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { JukeIcon } from "./brand/Icons";
import { useTranslations } from "next-intl";
import { Turntable } from "./brand/Turntable";
import "./analog-dialog.css";
import "./tutorial.css";

const STEPS = [
  { icon: "host", title: "host_title", desc: "host_desc" },
  { icon: "guests", title: "guest_title", desc: "guest_desc" },
  { icon: "listen", title: "listen_title", desc: "listen_desc" },
] as const;

export function TutorialModal() {
  const t = useTranslations("TutorialModal");
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <JukeIcon name="help" />
          {t("btn_text")}
        </Button>
      </DialogTrigger>
      <DialogContent className="analog-dialog room-guide">
        <DialogHeader className="text-left">
          <div className="dialog-scale" aria-hidden="true">
            <JukeIcon name="wave" /> QUICK GUIDE <i />
          </div>
          <div className="guide-cover">
            <div>
              <DialogTitle>{t("title")}</DialogTitle>
              <DialogDescription>{t("description")}</DialogDescription>
            </div>
            <div className="guide-deck">
              <Turntable />
            </div>
          </div>
        </DialogHeader>
        <ol>
          {STEPS.map(({ icon, title, desc }, index) => (
            <li key={title}>
              <span className="guide-icon">
                <JukeIcon name={icon} />
              </span>
              <div>
                <h3>
                  <span aria-hidden="true">0{index + 1}</span>
                  {t(title)}
                </h3>
                <p>{t(desc)}</p>
              </div>
            </li>
          ))}
        </ol>
        <DialogClose asChild>
          <Button size="lg" className="mt-1 shrink-0">
            {t("done")}
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
