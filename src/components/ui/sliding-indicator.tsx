"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

// 세그먼트 모양 컨트롤의 선택 알약을 항목 사이로 미끄러뜨린다. Tabs와 SegmentedControl이 쓴다.
// 화면에서 직접 쓰지 말고 이 두 컴포넌트를 쓴다.
//
// 컴포넌트 쪽 규칙: 컨테이너에 `group/segment relative`와 이 훅이 돌려준 ref를 달고,
// 첫 자식으로 <SlidingIndicator />를 둔다. 항목은 `relative`로 알약 위에 그려지게 하고,
// 선택 항목 배경은 알약이 준비되기 전에만 그린다(`group-data-[indicator]/segment:`로 끈다).
//
// - 선택 항목은 DOM 속성(탭의 data-state, 라디오의 aria-checked)을 지켜보고 찾는다.
//   선택 값을 따로 복제하지 않아 상태의 기준은 늘 그 컴포넌트다.
// - 위치는 컨테이너 안 좌표(offset*)로 잰다. 화면 좌표로 애니메이션하면 전환과 함께 스크롤이
//   바뀔 때 알약이 위아래로 튄다. 부모 transform의 영향도 받지 않는다.
// - JS가 붙기 전(SSR·하이드레이션 전)에는 선택 항목이 스스로 알약 배경을 그린다.
//   첫 배치가 끝나면 컨테이너에 data-indicator를 붙여 알약을 이 요소로 넘긴다.
// - ref 콜백이라 비율 선택처럼 탭 전환으로 컨테이너가 다시 마운트돼도 새 요소에 다시 붙는다.
export function useSlidingIndicator(activeSelector: string) {
  return React.useCallback(
    (container: HTMLElement | null) => {
      if (!container) return;
      const indicator = container.querySelector<HTMLElement>(
        ':scope > [data-slot="sliding-indicator"]',
      );
      if (!indicator) return;

      const place = () => {
        const active = container.querySelector<HTMLElement>(
          `:scope > ${activeSelector}`,
        );
        if (!active) {
          container.removeAttribute("data-indicator");
          return;
        }
        indicator.style.width = `${active.offsetWidth}px`;
        indicator.style.height = `${active.offsetHeight}px`;
        indicator.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
        indicator.toggleAttribute(
          "data-disabled",
          active.matches(":disabled, [data-disabled]"),
        );

        if (!container.hasAttribute("data-indicator")) {
          // 첫 배치는 미끄러지면 안 된다. 강제 리플로로 위치를 먼저 확정한 뒤 transition을 켠다.
          // `void el.offsetWidth` 같은 속성 읽기는 React Compiler가 안 쓰는 값으로 보고 지운다
          // (그래서 다시 마운트될 때 왼쪽 끝에서 미끄러져 들어왔다). 메서드 호출은 남는다.
          indicator.getBoundingClientRect();
          container.setAttribute("data-indicator", "");
        }
      };

      // 컨테이너 크기는 그대로인데 항목 너비만 바뀌는 경우(글자 너비를 따르는 탭에서 웹폰트가
      // 늦게 들어올 때)가 있어 항목도 하나씩 지켜본다. 알약 자신은 뺀다.
      const resizeObserver = new ResizeObserver(place);
      const watchSizes = () => {
        resizeObserver.disconnect();
        resizeObserver.observe(container);
        for (const item of container.children) {
          if (item !== indicator) resizeObserver.observe(item);
        }
      };

      place();
      watchSizes();
      // 선택 변경·비활성 변경·항목 추가/제거(프로필의 "생성 요청" 탭)를 따라간다.
      const mutationObserver = new MutationObserver((records) => {
        place();
        // 지켜보는 것은 직계 자식뿐이라 항목 안쪽 변화에는 다시 붙이지 않는다.
        if (
          records.some(
            (record) =>
              record.type === "childList" && record.target === container,
          )
        ) {
          watchSizes();
        }
      });
      mutationObserver.observe(container, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: [
          "data-state",
          "aria-checked",
          "disabled",
          "data-disabled",
        ],
      });

      return () => {
        mutationObserver.disconnect();
        resizeObserver.disconnect();
      };
    },
    [activeSelector],
  );
}

export function SlidingIndicator({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      data-slot="sliding-indicator"
      className={cn(
        "pointer-events-none invisible absolute top-0 left-0 rounded-md bg-card shadow-sm",
        "group-data-[indicator]/segment:visible data-[disabled]:opacity-50",
        // motion-reduce:transition-none은 group 변형보다 우선순위가 낮아 안 먹으므로 motion-safe로 켠다.
        "ease-[cubic-bezier(0.32,0.72,0,1)] motion-safe:group-data-[indicator]/segment:transition-[transform,width,height,opacity] motion-safe:group-data-[indicator]/segment:duration-300",
        className,
      )}
    />
  );
}

/** 항목이 role="radio"로 그려지는 컨트롤(SegmentedControl)의 선택 항목 */
export const CHECKED_RADIO_SELECTOR = '[role="radio"][aria-checked="true"]';
