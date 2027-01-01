import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2 } from "lucide-react";

import { deleteAccount } from "../api/profile";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../lib/errors";
import Button from "./ui/Button";
import { Field, Input } from "./ui/Field";
import { useToast } from "./ui/Toast";

function DeleteAccount() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await deleteAccount(password);
      toast.success("Your account was deleted");
      navigate("/");
      logout();
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't delete your account."));
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 rounded-card border border-lost/40 bg-white p-6">
      <h2 className="text-xl font-bold tracking-tight">Delete account</h2>
      <p className="mt-1 text-sm text-muted">
        Removes your posts, photos, claims and comments, and blanks your chat
        messages. This can't be undone, so download your data first if you want it.
      </p>

      {open ? (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <Field label="Your password" htmlFor="delete-password">
            <Input
              id="delete-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <div className="flex gap-2">
            <Button type="submit" variant="danger" size="sm" disabled={busy || !password}>
              {busy ? "Deleting..." : "Delete permanently"}
            </Button>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="danger" size="sm" className="mt-4" onClick={() => setOpen(true)}>
          <Trash2 size={16} />
          Delete my account
        </Button>
      )}
    </section>
  );
}

export default DeleteAccount;