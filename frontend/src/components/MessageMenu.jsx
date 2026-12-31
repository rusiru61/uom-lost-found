import { useState } from "react";
import { Copy, Flag, MoreVertical } from "lucide-react";

import { reportMessage } from "../api/chat";
import ReportButton from "./ReportButton";
import { useToast } from "./ui/Toast";

const OPTION =
  "inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-muted hover:text-ink";

/**
 * The three dots beside a message. Its options open on their own line under the
 * message, so the scrolling chat box can never cut them off.
 */
function MessageMenu({ message, mine }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message.text);
      toast.success("Message copied");
    } catch {
      toast.error("Couldn't copy it. Select the text and copy it by hand.");
    }
    setOpen(false);
  }

  function handleKeyDown(e) {
    if (e.key === "Escape") setOpen(false);
  }

  return (
    <>
      {/* Hidden until hover or focus only where there is a mouse */}
      <button
        type="button"
        aria-label="Message options"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={handleKeyDown}
        className="shrink-0 rounded-full p-1.5 text-muted hover:text-ink focus-visible:opacity-100 aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
      >
        <MoreVertical size={16} />
      </button>

      {open && (
        <div
          onKeyDown={handleKeyDown}
          className={`mt-1 flex w-full gap-2 ${mine ? "justify-end" : "justify-start"}`}
        >
          <button type="button" className={OPTION} onClick={copy}>
            <Copy size={14} />
            Copy
          </button>
          {!mine && (
            <button
              type="button"
              className={OPTION}
              onClick={() => {
                setReporting(true);
                setOpen(false);
              }}
            >
              <Flag size={14} />
              Report
            </button>
          )}
        </div>
      )}

      {reporting && (
        <div className="w-full">
          <ReportButton
            startOpen
            onCancel={() => setReporting(false)}
            note="Admins see only this message, not the rest of your chat."
            send={(data) => reportMessage(message.id, data)}
          />
        </div>
      )}
    </>
  );
}

export default MessageMenu;