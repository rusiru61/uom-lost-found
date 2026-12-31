import { useState } from "react";

import { unbanUser } from "../api/admin";
import { getErrorMessage } from "../lib/errors";
import BanControl from "./BanControl";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import { useToast } from "./ui/Toast";

function UserRow({ user, onChanged }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function unban() {
    setBusy(true);
    try {
      await unbanUser(user.id);
      toast.success("User unbanned");
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't unban this user."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{user.name}</span>
        {user.banned && <Badge status="rejected">Banned</Badge>}
        {user.is_admin && <Badge status="resolved">Admin</Badge>}
      </div>
      <p className="mt-1 break-all text-sm text-muted">{user.email}</p>
      {user.ban_reason && <p className="mt-2 text-sm">Reason: {user.ban_reason}</p>}

      {!user.is_admin && (
        <div className="mt-3 flex flex-wrap gap-2">
          {user.banned ? (
            <Button size="sm" variant="secondary" disabled={busy} onClick={unban}>
              Unban
            </Button>
          ) : (
            <BanControl userId={user.id} onChanged={onChanged} />
          )}
        </div>
      )}
    </div>
  );
}

export default UserRow;