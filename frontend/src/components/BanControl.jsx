import { useId, useState } from "react";

import { banUser } from "../api/admin";
import { getErrorMessage } from "../lib/errors";
import Button from "./ui/Button";
import { Field, Input } from "./ui/Field";
import { useToast } from "./ui/Toast";

/** A button that asks for a reason before banning someone. */
function BanControl({ userId, label = "Ban", onChanged }) {
  const toast = useToast();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await banUser(userId, reason.trim());
      toast.success("User banned");
      setOpen(false);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't ban this user."));
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button size="sm" variant="danger" onClick={() => setOpen(true)}>
        {label}
      </Button>
    );
  }

  return (
    <form onSubmit={submit} className="w-full space-y-3">
      <Field
        label="Reason for the ban"
        htmlFor={inputId}
        hint="They see this when they try to log in. Don't name who reported them."
      >
        <Input
          id={inputId}
          value={reason}
          maxLength={200}
          autoFocus
          onChange={(e) => setReason(e.target.value)}
        />
      </Field>
      <div className="flex gap-2">
        <Button
          type="submit"
          size="sm"
          variant="danger"
          disabled={busy || reason.trim().length < 3}
        >
          {busy ? "Banning..." : "Confirm ban"}
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export default BanControl;