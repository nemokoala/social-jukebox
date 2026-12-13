// nemo-ui 공통 컴포넌트(asChild)가 쓰는 Slot 을 이 프로젝트의 Radix 패키지에 연결한다.
import { Slot as RadixSlot } from "radix-ui";

export const Slot = RadixSlot.Root;
