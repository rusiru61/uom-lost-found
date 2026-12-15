import { MessageCircle } from "lucide-react";

import { getConversations } from "../api/conversations";
import ConversationRow from "../components/ConversationRow";
import PagedList from "../components/PagedList";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

function Messages() {
  useDocumentTitle("Messages");

  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
        Messages
      </h1>
      <p className="mt-2 text-muted">
        Your conversations with buyers and sellers on the marketplace.
      </p>

      <div className="mt-8">
        <PagedList
          fetchPage={getConversations}
          renderItem={(conversation) => (
            <ConversationRow conversation={conversation} />
          )}
          empty={
            <EmptyState
              icon={MessageCircle}
              title="No messages yet"
              text="Message a seller from any listing, and conversations will show up here."
              action={<Button to="/marketplace">Browse the marketplace</Button>}
            />
          }
        />
      </div>
    </div>
  );
}

export default Messages;