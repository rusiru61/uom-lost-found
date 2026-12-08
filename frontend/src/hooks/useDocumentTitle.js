import { useEffect } from "react";

const SITE = "UoM Lost & Found";

/** Sets the browser tab title, like "Browse items | UoM Lost & Found". */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : SITE;
  }, [title]);
}