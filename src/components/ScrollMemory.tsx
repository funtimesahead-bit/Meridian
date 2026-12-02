"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/* Puts you back where you were on a list page. Leave the Quizzes page from
   halfway down, play a quiz, press "← Quizzes" (or the browser's Back), and
   you land where you left off instead of at the top. */

const KEY = "meridian.scroll.v1";
/** Pages whose own games, quizzes and pages link back to them. */
const LISTS = ["/games", "/quizzes", "/dailies", "/learn"];

function read(): Record<string, number> {
  try {
    return JSON.parse(window.sessionStorage.getItem(KEY) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
}

function write(store: Record<string, number>) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // Without storage, pages simply open at the top.
  }
}

export function ScrollMemory() {
  const pathname = usePathname();
  const previous = useRef<string | null>(null);
  const popped = useRef(false);
  /** Set when a link is clicked, so the jump to the next page's top is not saved as this page's spot. */
  const leaving = useRef(false);

  // Remember how far down the current page is scrolled.
  useEffect(() => {
    leaving.current = false;
    let frame = 0;
    const store = (y: number) => {
      const all = read();
      all[pathname] = y;
      write(all);
    };
    const save = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!leaving.current && window.location.pathname === pathname) store(window.scrollY);
      });
    };
    // Clicking a link: save the spot now, then ignore scrolling until the next page.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!link || link.getAttribute("href")?.startsWith("#")) return;
      cancelAnimationFrame(frame);
      store(window.scrollY);
      leaving.current = true;
      // A link that opens elsewhere (a new tab) leaves this page in place.
      window.setTimeout(() => {
        leaving.current = false;
      }, 2000);
    };
    window.addEventListener("scroll", save, { passive: true });
    document.addEventListener("click", onClick, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", save);
      document.removeEventListener("click", onClick, true);
    };
  }, [pathname]);

  useEffect(() => {
    const onPop = () => {
      popped.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Coming back to a page: scroll to where it was left.
  useEffect(() => {
    const from = previous.current;
    previous.current = pathname;
    if (from === null) return;
    const cameBack =
      popped.current || LISTS.some((list) => pathname === list && from.startsWith(`${list}/`));
    popped.current = false;
    if (!cameBack) return;
    const y = read()[pathname];
    if (!y) return;
    // The page may still be growing (cards, images), so keep trying briefly.
    let tries = 0;
    let timer = 0;
    const attempt = () => {
      window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
      if (Math.abs(window.scrollY - y) > 2 && tries++ < 25) timer = window.setTimeout(attempt, 40);
    };
    timer = window.setTimeout(attempt, 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
