import { useDocumentTitle } from "../hooks/useDocumentTitle";

const CONTACT = "weraheraweerasekara@gmail.com";

const SECTIONS = [
  {
    title: "What we store",
    points: [
      "Your name, email, and phone number if you add one. Your password is stored only as a one-way hash.",
      "What you post: items, listings, photos, comments, claims and your answers to verification questions, loans, and reports.",
      "Chat messages, how far you've read them if read receipts are on, saved searches and alerts.",
      "Your logins, and your device's notification address if you turn notifications on.",
    ],
  },
  {
    title: "Who can see it",
    points: [
      "Items, listings, photos, comments and your name on them are public. Anyone with a photo's link can open it.",
      "Your claim and your answer are shown to the person who posted the item.",
      "Your phone number is shown to the other person once a claim is approved.",
      "A chat is between two people. Admins see a single message only if it's reported, and a copy is kept with the report.",
      "Admins can see names and email addresses, reports, and reported posts.",
    ],
  },
  {
    title: "Services that handle it",
    points: [
      "MongoDB Atlas stores the database, and Cloudinary stores photos. We remove location and camera details from new photos before upload.",
      "Brevo sends our emails and keeps a record of what was sent.",
      "Cloudflare serves the website and SnapDeploy runs the server. Both can see your IP address.",
      "If you turn notifications on, they travel through your browser maker's push service.",
    ],
  },
  {
    title: "In your browser",
    points: [
      "Your login is kept in this browser's local storage. We add no advertising or analytics.",
    ],
  },
  {
    title: "How long, and your choices",
    points: [
      "Data is kept until you delete it or ask us to. Old items are archived, not deleted.",
      "You can download your data from your profile, and switch off emails, notifications and read receipts.",
      "You can delete your account from your profile. Your posts, photos, claims and comments are removed, and your chat messages are blanked.",
      "Reports and the admin log stay, without your name. A reported message is kept until an admin has handled it.",
      "If you're suspended and want your account deleted, email us. We then keep a scrambled form of your email so it can't sign up again.",
    ],
  },
];

function Privacy() {
  useDocumentTitle("Privacy");

  return (
    <article className="mx-auto max-w-2xl">
      <h1 className="text-4xl font-extrabold tracking-tight">Privacy</h1>
      <p className="mt-3 text-muted">
        UoM Lost &amp; Found is a student portfolio project. It isn't run by the
        University of Moratuwa. This page describes what it does with your data,
        and isn't legal advice. Last updated 31 December 2026.
      </p>

      {SECTIONS.map((section) => (
        <section key={section.title} className="mt-8">
          <h2 className="text-xl font-bold tracking-tight">{section.title}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
            {section.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>
      ))}

      <p className="mt-8 text-sm">
        Questions or requests:{" "}
        <a href={`mailto:${CONTACT}`} className="font-semibold text-brand-600 underline">
          {CONTACT}
        </a>
      </p>
    </article>
  );
}

export default Privacy;