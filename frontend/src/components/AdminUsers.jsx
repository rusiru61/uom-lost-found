import { useState } from "react";
import { Users } from "lucide-react";

import { getUsers } from "../api/admin";
import PagedList from "./PagedList";
import UserRow from "./UserRow";
import Button from "./ui/Button";
import EmptyState from "./ui/EmptyState";
import { Input } from "./ui/Field";

function AdminUsers() {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [bannedOnly, setBannedOnly] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const filter = JSON.stringify({ q, bannedOnly });

  function search(event) {
    event.preventDefault();
    setQ(text.trim());
  }

  return (
    <>
      <form onSubmit={search} role="search" className="flex gap-2">
        <Input
          type="search"
          aria-label="Search by name or email"
          placeholder="Name or email"
          value={text}
          maxLength={80}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" size="sm">
          Search
        </Button>
      </form>

      <label className="mt-3 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={bannedOnly}
          onChange={(e) => setBannedOnly(e.target.checked)}
        />
        Banned users only
      </label>

      <div className="mt-4">
        <PagedList
          key={`${filter}-${reloadKey}`}
          fetchPage={getUsers}
          filter={filter}
          renderItem={(user) => (
            <UserRow user={user} onChanged={() => setReloadKey((k) => k + 1)} />
          )}
          empty={
            <EmptyState
              icon={Users}
              title="No users found"
              text="Try a different name or email."
            />
          }
        />
      </div>
    </>
  );
}

export default AdminUsers;