import {
  Camera,
  CheckCircle2,
  HeartHandshake,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";

import Button from "../components/ui/Button";
import { LOCATIONS } from "../lib/constants";

const steps = [
  {
    icon: Camera,
    title: "Post it",
    text: "Add a photo and the spot where you lost or found the item.",
  },
  {
    icon: ShieldCheck,
    title: "Claim it with proof",
    text: "Owners describe details only they would know, so claims stay honest.",
  },
  {
    icon: HeartHandshake,
    title: "Get it back",
    text: "The finder approves the claim and you arrange the handover.",
  },
];

function Landing() {
  return (
    <>
      <section className="grid flex-1 items-center gap-10 px-6 pb-12 pt-4 md:px-10 lg:grid-cols-2">
        <div>
          <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl">
            Lost something on campus?{" "}
            <span className="text-brand-gradient">Get it back.</span>
          </h1>

          <p className="mt-6 max-w-md text-base text-muted md:text-lg">
            Post what you lost or found around EOE, E1, the canteen and the
            hostels. Owners claim items with proof, so things reach the right
            person.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button to="/browse" size="lg">
              Browse items
            </Button>
            <Button to="/create-item" variant="secondary" size="lg">
              Post an item
            </Button>
          </div>

          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted">
            <li>Free for UoM students</li>
            <li>Posting takes a minute</li>
            <li>Claims need proof</li>
          </ul>
        </div>

        {/* Decorative sample cards */}
        <div
          aria-hidden="true"
          className="relative mx-auto h-[360px] w-full max-w-md"
        >
          <div className="absolute left-0 top-2 w-60 rounded-3xl border border-line bg-white p-4 shadow-soft">
            <span className="inline-block rounded-full bg-lost/10 px-3 py-1 text-xs font-semibold text-lost">
              Lost
            </span>
            <p className="mt-3 font-bold">Casio fx-991EX</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted">
              <MapPin size={12} /> EOE, Lecture Hall 2
            </p>
          </div>

          <div className="absolute right-0 top-24 w-64 rounded-3xl bg-ink p-5 text-white shadow-soft">
            <span className="inline-block rounded-full bg-found px-3 py-1 text-xs font-semibold">
              Found
            </span>
            <p className="mt-3 text-lg font-bold">Student ID card</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-white/70">
              <MapPin size={12} /> E1 canteen
            </p>
            <span className="mt-4 inline-block rounded-full bg-white px-4 py-2 text-xs font-semibold text-ink">
              Claim this item
            </span>
          </div>

          <div className="absolute bottom-4 left-6 flex items-center gap-2 rounded-full border border-line bg-white px-4 py-3 text-sm font-semibold shadow-soft">
            <CheckCircle2 size={18} className="text-found" />
            Claim approved
          </div>
        </div>
      </section>

      <section className="grid gap-4 px-6 pb-10 md:grid-cols-3 md:px-10">
        {steps.map(({ icon: Icon, title, text }) => (
          <div
            key={title}
            className="rounded-card border border-line bg-white p-6"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
              <Icon size={22} />
            </span>
            <h3 className="mt-4 text-lg font-bold tracking-tight">{title}</h3>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </div>
        ))}
      </section>

      <section className="flex flex-wrap items-center gap-3 border-t border-line px-6 py-6 md:px-10">
        <p className="mr-2 text-sm font-semibold">Search by campus spot</p>
        {LOCATIONS.map((l) => (
          <Link
            key={l}
            to={`/browse?location=${encodeURIComponent(l)}`}
            className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold transition hover:border-brand-500/40 hover:bg-brand-50"
          >
            {l}
          </Link>
        ))}
      </section>
    </>
  );
}

export default Landing;