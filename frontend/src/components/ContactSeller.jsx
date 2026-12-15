import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getConversationFor, startConversation } from "../api/conversations";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../lib/errors";
import Button from "./ui/Button";
import { Field, Textarea } from "./ui/Field";
import Skeleton from "./ui/Skeleton";
import { useToast } from "./ui/Toast";

const card = "rounded-card border border-line bg-white p-6 md:p-8";
const OPENER = "Hi, is this still available?";

function ContactSeller({ listing }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [lookup, setLookup] = useState({ listingId: null, conversationId: null });
  const [text, setText] = useState(OPENER);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    getConversationFor(listing.id)
      .then((result) => {
        if (!cancelled) {
          setLookup({ listingId: listing.id, conversationId: result.conversation_id });
        }
      })
      .catch(() => {
        // Treat a failed lookup as "no conversation yet"; sending reports real errors
        if (!cancelled) setLookup({ listingId: listing.id, conversationId: null });
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, listing.id]);

  async function submit(e) {
    e.preventDefault();

    const value = text.trim();
    if (!value || sending) return;

    setSending(true);
    try {
      const started = await startConversation(listing.id, value);
      navigate(`/messages/${started.conversation_id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't send your message. Try again."));
      setSending(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <section className={card}>
        <h2 className="text-xl font-bold tracking-tight">Interested?</h2>
        <p className="mt-1 text-sm text-muted">
          Log in with your account to message the seller.
        </p>
        <Button to="/login" className="mt-5">
          Log in to message the seller
        </Button>
      </section>
    );
  }

  if (lookup.listingId !== listing.id) {
    return <Skeleton className="h-28 w-full rounded-card" />;
  }

  if (lookup.conversationId) {
    return (
      <section className={card}>
        <h2 className="text-xl font-bold tracking-tight">You've messaged the seller</h2>
        <p className="mt-1 text-sm text-muted">Pick up where you left off.</p>
        <Button to={`/messages/${lookup.conversationId}`} className="mt-5">
          Continue conversation
        </Button>
      </section>
    );
  }

  if (listing.status === "sold") {
    return (
      <section className={card}>
        <h2 className="text-xl font-bold tracking-tight">This listing has been sold.</h2>
        <p className="mt-1 text-sm text-muted">
          Browse the marketplace for something similar.
        </p>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className={card}>
      <h2 className="text-xl font-bold tracking-tight">Message the seller</h2>

      <div className="mt-4">
        <Field
          label={`Message to ${listing.seller_name ?? "the seller"}`}
          htmlFor="contact-message"
        >
          <Textarea
            id="contact-message"
            rows={3}
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
      </div>

      <Button type="submit" className="mt-5" disabled={sending || !text.trim()}>
        {sending ? "Sending..." : "Send message"}
      </Button>
    </form>
  );
}

export default ContactSeller;