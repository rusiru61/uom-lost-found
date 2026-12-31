import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Copy,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";

import { getHandover } from "../api/claims";
import { initials, toWhatsAppNumber } from "../lib/format";
import Button from "./ui/Button";
import { useToast } from "./ui/Toast";

function HandoverCard({ itemId }) {
  const toast = useToast();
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
  const claimant = role === "claimant";

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(contact.phone);
      toast.success("Number copied");
    } catch {
      toast.error("Couldn't copy it. Select the number and copy it by hand.");
    }
  }

  return (
    <section className="overflow-hidden rounded-card border-2 border-brand-500 bg-white">
      <div className="bg-brand-50 px-6 py-5 md:px-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-found/40 bg-white px-3 py-1 text-xs font-semibold text-found">
          <CheckCircle2 size={14} />
          Claim approved
        </span>

        <h2 className="mt-3 text-xl font-bold tracking-tight">Arrange the handover</h2>
        <p className="mt-1 text-sm text-muted">
          {claimant
            ? `The person who posted this item approved your claim. Contact ${contact.name} to get your item back.`
            : `You approved this claim. Contact ${contact.name} to hand the item over.`}
        </p>
      </div>

      <div className="p-6 md:p-8">
        <div className="flex flex-col gap-5 rounded-2xl border border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-lg font-extrabold text-white"
            >
              {initials(contact.name)}
            </span>

            <div className="min-w-0">
              <p className="truncate text-lg font-bold tracking-tight">{contact.name}</p>
              <p className="text-sm text-muted">
                {claimant ? "Posted this item" : "Claimed this item"}
              </p>
              {contact.phone && (
                <p className="mt-1 font-semibold tabular-nums">{contact.phone}</p>
              )}
            </div>
          </div>

          {contact.phone && (
            <div className="flex flex-wrap gap-2">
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
              <Button variant="secondary" size="sm" onClick={copyNumber}>
                <Copy size={16} />
                Copy number
              </Button>
            </div>
          )}
        </div>

        {!contact.phone && (
          <p className="mt-4 rounded-2xl bg-cream px-4 py-3 text-sm">
            {contact.name} hasn't added a contact number yet. Use the chat to agree
            on a time and place.
          </p>
        )}

        <ul className="mt-6 space-y-2.5 text-sm text-muted">
          <li className="flex items-start gap-2.5">
            <MapPin size={16} className="mt-0.5 shrink-0 text-brand-500" />
            Meet in a public spot on campus.
          </li>
          <li className="flex items-start gap-2.5">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand-500" />
            Check the item before you hand it over or take it.
          </li>
          <li className="flex items-start gap-2.5">
            <User size={16} className="mt-0.5 shrink-0 text-brand-500" />
            <span>
              Add your own number in your{" "}
              <Link to="/profile" className="font-semibold text-brand-600 hover:underline">
                profile
              </Link>{" "}
              so they can reach you.
            </span>
          </li>
        </ul>
      </div>
    </section>
  );
}

export default HandoverCard;