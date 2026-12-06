import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, PartyPopper, Phone } from "lucide-react";

import { getHandover } from "../api/claims";
import { toWhatsAppNumber } from "../lib/format";
import Button from "./ui/Button";

function HandoverCard({ itemId }) {
  const [handover, setHandover] = useState(null);

  useEffect(() => {
    let cancelled = false;

    getHandover(itemId)
      .then((data) => {
        if (!cancelled) setHandover(data);
      })
      .catch(() => {
        // Not a party to an approved claim: show nothing
      });

    return () => {
      cancelled = true;
    };
  }, [itemId]);

  if (!handover) return null;

  const { contact, your_role: role } = handover;

  return (
    <section className="rounded-card border border-brand-500/20 bg-brand-50 p-6 md:p-8">
      <div className="flex items-center gap-3">
        <PartyPopper className="text-brand-500" size={24} />
        <h2 className="text-xl font-bold tracking-tight">Arrange the handover</h2>
      </div>

      <p className="mt-2 text-sm text-muted">
        {role === "claimant"
          ? `Your claim was approved. Contact ${contact.name}, who posted this item.`
          : `You approved this claim. Contact ${contact.name} to hand the item over.`}
      </p>

      {contact.phone ? (
        <>
          <p className="mt-4 text-2xl font-extrabold tracking-tight">{contact.phone}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              href={`https://wa.me/${toWhatsAppNumber(contact.phone)}`}
              target="_blank"
              rel="noopener noreferrer"
              size="sm"
            >
              <MessageCircle size={16} />
              WhatsApp
            </Button>
            <Button href={`tel:${contact.phone}`} variant="secondary" size="sm">
              <Phone size={16} />
              Call
            </Button>
          </div>
        </>
      ) : (
        <p className="mt-4 text-sm">
          {contact.name} hasn't added a contact number yet. Leave a comment below
          and they can reply there.
        </p>
      )}

      <p className="mt-5 text-xs text-muted">
        Make sure your own number is in your{" "}
        <Link to="/profile" className="font-semibold text-brand-600 hover:underline">
          profile
        </Link>{" "}
        so they can reach you. Meet in a public spot on campus.
      </p>
    </section>
  );
}

export default HandoverCard;