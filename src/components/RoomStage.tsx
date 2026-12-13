import { JukeIcon } from "./brand/Icons";
import { Turntable } from "./brand/Turntable";

export function StageLabel({ active }: { active: boolean }) {
  return (
    <div className="stage-label" aria-hidden="true">
      <JukeIcon name="wave" />
      {active ? "NOW PLAYING" : "STANDBY"}
      <i /> <span>SIDE A</span>
    </div>
  );
}

export function RoomDeck({
  spinning,
  children,
}: {
  spinning?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="room-deck">
      <div>
        <Turntable spinning={spinning} />
      </div>
      {children}
    </div>
  );
}

export function EmptyQueue({ message }: { message: string }) {
  return (
    <div className="empty-tracks">
      <div aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <p>{message}</p>
    </div>
  );
}
