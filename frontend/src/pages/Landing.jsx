import { Camera, HeartHandshake, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

import LatestItems from "../components/LatestItems";
import Button from "../components/ui/Button";
import { LOCATIONS } from "../lib/constants";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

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
  useDocumentTitle();
  return (
    <>
      <section className="flex flex-col items-center px-6 pb-14 pt-12 text-center md:px-10 md:pb-20 md:pt-20">
        <h1 className="max-w-4xl text-5xl font-extrabold leading-[1.12] tracking-tight md:text-7xl">
          Lost something on campus?{" "}
          <span className="text-brand-gradient">Get it back.</span>
        </h1>

        <p className="mt-6 max-w-xl text-base text-muted md:text-lg">
          Post what you lost or found around EOE, E1, the canteen and the
          hostels. Owners claim items with proof, so things reach the right
          person.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button to="/browse" size="lg">
            Browse items
          </Button>
          <Button to="/create-item" variant="secondary" size="lg">
            Post an item
          </Button>
        </div>

        <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-1 text-xs text-muted">
          <li>Free for UoM students</li>
          <li>Posting takes a minute</li>
          <li>Claims need proof</li>
        </ul>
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

      <section className="px-6 pb-10 md:px-10">
        <div className="flex flex-col items-start justify-between gap-4 rounded-card bg-ink p-6 text-white md:flex-row md:items-center md:p-8">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">
              Hostel marketplace
            </h2>
            <p className="mt-1 text-sm text-white/70">
              Buy, sell or give away second-hand books, calculators and hostel
              items.
            </p>
          </div>
          <Button to="/marketplace" variant="secondary">
            Visit the marketplace
          </Button>
        </div>
      </section>

      <LatestItems />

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