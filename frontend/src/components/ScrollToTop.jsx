import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Every page opens at the top. The browser's own scroll memory fights with pages
 * that load in pieces, which caused random jumps when coming back to a page,
 * so it is switched off.
 */
function ScrollToTop() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default ScrollToTop;