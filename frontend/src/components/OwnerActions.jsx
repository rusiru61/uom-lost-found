import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Pencil, Trash2 } from "lucide-react";

import { deleteItem, resolveItem } from "../api/items";
import { getErrorMessage } from "../lib/errors";
import Button from "./ui/Button";
import { useToast } from "./ui/Toast";

const CONFIRMS = {
  resolve: {
    text: "Mark this item as returned? Pending claims will be rejected and the item closed.",
    button: "Yes, mark returned",
  },
  delete: {
    text: "Delete this item? Its claims and comments are removed too. This can't be undone.",
    button: "Yes, delete",
  },
};

function OwnerActions({ item, onChanged }) {
  const navigate = useNavigate();
  const toast = useToast();

  const [confirming, setConfirming] = useState(null); // "resolve" | "delete" | null
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      if (confirming === "delete") {
        await deleteItem(item.id);
        toast.success("Item deleted");
        navigate("/browse");
      } else {
        await resolveItem(item.id);
        toast.success("Item marked as returned");
        onChanged?.();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "That didn't work. Try again."));
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  }

  return (
    <section className="rounded-card border border-line bg-white p-6 md:p-8">
      <h2 className="text-xl font-bold tracking-tight">Manage your post</h2>

      {confirming ? (
        <div className="mt-4">
          <p className="text-sm">{CONFIRMS[confirming].text}</p>
          <div className="mt-4 flex gap-2">
            <Button
              size="sm"
              variant={confirming === "delete" ? "danger" : "primary"}
              disabled={busy}
              onClick={confirm}
            >
              {busy ? "Working..." : CONFIRMS[confirming].button}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => setConfirming(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button to={`/items/${item.id}/edit`} variant="secondary" size="sm">
            <Pencil size={16} />
            Edit
          </Button>

          {item.status !== "resolved" && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirming("resolve")}
            >
              <CheckCircle2 size={16} />
              Mark as returned
            </Button>
          )}

          <Button variant="danger" size="sm" onClick={() => setConfirming("delete")}>
            <Trash2 size={16} />
            Delete
          </Button>
        </div>
      )}
    </section>
  );
}

export default OwnerActions;