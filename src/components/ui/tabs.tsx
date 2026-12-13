"use client";

import * as React from "react";
import type { VariantProps } from "class-variance-authority";
import { Tabs as TabsPrimitive } from "radix-ui";

import {
  SlidingIndicator,
  useSlidingIndicator,
} from "@/components/ui/sliding-indicator";
import { cn } from "@/lib/utils";
import { tabsListVariants, useAppearance } from "./appearance";

// Radix가 활성 탭을 자식에 알려 주지 않으므로 트리거의 data-state로 찾는다.
const ACTIVE_TAB_SELECTOR = '[role="tab"][data-state="active"]';

// 탭이 바뀌면 새로 보이는 패널에 방향(data-motion)을 적는다. 움직일지와 모양은 테마 클래스가 정한다.
// 선택 값을 따로 들지 않고 트리거의 data-state를 지켜보므로 제어·비제어 동작은 Radix 그대로다.
// 처음 그릴 때와 바깥 탭을 따라 새로 마운트될 때는 적지 않는다.
function useTabsMotion() {
  return React.useCallback((root: HTMLElement | null) => {
    if (!root) return;
    // 안쪽에 겹친 Tabs의 탭은 그쪽 몫이다.
    const ownTabs = () =>
      Array.from(root.querySelectorAll<HTMLElement>('[role="tab"]')).filter(
        (tab) => tab.closest('[data-slot="tabs"]') === root,
      );
    let previous = ownTabs().find((tab) => tab.matches(ACTIVE_TAB_SELECTOR));

    const observer = new MutationObserver((records) => {
      // 패널 안의 다른 Radix 요소도 data-state를 바꾼다. 탭이 바뀐 경우만 본다.
      if (
        !records.some(
          (record) => (record.target as Element).getAttribute("role") === "tab",
        )
      )
        return;
      const tabs = ownTabs();
      const current = tabs.find((tab) => tab.matches(ACTIVE_TAB_SELECTOR));
      if (!current || current === previous) return;
      const from = previous ? tabs.indexOf(previous) : -1;
      previous = current;
      if (from < 0) return;
      const panel = document.getElementById(
        current.getAttribute("aria-controls") ?? "",
      );
      panel?.setAttribute(
        "data-motion",
        tabs.indexOf(current) > from ? "forward" : "backward",
      );
    });
    observer.observe(root, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state"],
    });
    return () => observer.disconnect();
  }, []);
}

function Tabs({
  className,
  ...props
}: Omit<React.ComponentProps<typeof TabsPrimitive.Root>, "ref">) {
  const styles = useAppearance();
  const rootRef = useTabsMotion();

  return (
    <TabsPrimitive.Root
      ref={rootRef}
      data-slot="tabs"
      className={cn(styles.Tabs, className)}
      {...props}
    />
  );
}

function TabsList({
  className,
  variant = "default",
  children,
  ...props
}: Omit<React.ComponentProps<typeof TabsPrimitive.List>, "ref"> &
  VariantProps<typeof tabsListVariants>) {
  const styles = useAppearance();
  const listRef = useSlidingIndicator(ACTIVE_TAB_SELECTOR);

  return (
    <TabsPrimitive.List
      ref={listRef}
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(styles.tabsListVariants({ variant }), className)}
      {...props}
    >
      <SlidingIndicator className={styles.TabsIndicator} />
      {children}
    </TabsPrimitive.List>
  );
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  const styles = useAppearance();
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(styles.TabsTrigger, className)}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  const styles = useAppearance();
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn(styles.TabsContent, className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
