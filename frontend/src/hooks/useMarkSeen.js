import { useEffect, useRef } from "react";

/**
 * Calls markRead(messageId) once the element is on screen in a visible tab.
 * A chat further down the page, or in a background tab, hasn't been read.
 */
export function useMarkSeen(elementRef, messageId, markRead) {
  const marked = useRef(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || !messageId || !markRead) return;

    let inView = !window.IntersectionObserver;

    function mark() {
      if (!inView || document.visibilityState !== "visible") return;
      if (marked.current === messageId) return;

      marked.current = messageId;
      // Forget a failure, so the next look tries again
      Promise.resolve(markRead(messageId)).catch(() => {
        marked.current = null;
      });
    }

    const observer =
      window.IntersectionObserver &&
      new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          mark();
        },
        { threshold: 0.5 }
      );
    observer?.observe(element);
    document.addEventListener("visibilitychange", mark);
    mark();

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", mark);
    };
  }, [elementRef, messageId, markRead]);
}