import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, MessageCircle, Pencil, RotateCcw, Trash2 } from "lucide-react";

import { deleteListing, setListingStatus } from "../api/listings";
import { getErrorMessage } from "../lib/errors";
import Button from "./ui/Button";
import { useToast } from "./ui/Toast";

function ListingOwnerActions({ listing, onChanged }) {
  const navigate = useNavigate();
  const toast = useToast();

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const sold = listing.status === "sold";

  async function toggleSold() {
    setBusy(true);
    try {
      await setListingStatus(listing.id, sold ? "active" : "sold");
      toast.success(sold ? "Listing is available again" : "Marked as sold");
      onChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "That didn't work. Try again."));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await deleteListing(listing.id);
      toast.success("Listing deleted");
      navigate("/marketplace");
    } catch (err) {
      toast.error(getErrorMessage(err, "That didn't work. Try again."));
      setBusy(false);
      setConfirmingDelete(false);
    }
  }

  return (
    <section className="rounded-card border border-line bg-white p-6 md:p-8">
      <h2 className="text-xl font-bold tracking-tight">Manage your listing</h2>

      {confirmingDelete ? (
        <div className="mt-4">
          <p className="text-sm">Delete this listing? This can't be undone.</p>
          <div className="mt-4 flex gap-2">
            <Button size="sm" variant="danger" disabled={busy} onClick={remove}>
              {busy ? "Deleting..." : "Yes, delete"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => setConfirmingDelete(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button to="/messages" variant="secondary" size="sm">
            <MessageCircle size={16} />
            Messages
          </Button>

          <Button to={`/marketplace/${listing.id}/edit`} variant="secondary" size="sm">
            <Pencil size={16} />
            Edit
          </Button>

          {listing.kind !== "lend" && (
            <Button variant="secondary" size="sm" disabled={busy} onClick={toggleSold}>
              {sold ? <RotateCcw size={16} /> : <CheckCircle2 size={16} />}
              {sold ? "Mark as available" : "Mark as sold"}
            </Button>
          )}

          <Button variant="danger" size="sm" onClick={() => setConfirmingDelete(true)}>
            <Trash2 size={16} />
            Delete
          </Button>
        </div>
      )}
    </section>
  );
}

export default ListingOwnerActions;