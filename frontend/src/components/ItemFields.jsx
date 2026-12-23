import { CATEGORIES, LOCATIONS } from "../lib/constants";
import { Field, Input, Select, Textarea } from "./ui/Field";
import { todayISO } from "../lib/dates";

const TYPES = [
  { value: "lost", label: "I lost something" },
  { value: "found", label: "I found something" },
];

function ItemFields({ form, setForm, errors = {}, showStatus = true }) {
  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const categories = CATEGORIES.includes(form.category)
    ? CATEGORIES
    : [form.category, ...CATEGORIES];

  return (
    <>
      {showStatus && (
        <div
          role="group"
          aria-label="Item type"
          className="grid grid-cols-2 gap-1 rounded-full bg-brand-50 p-1"
        >
          {TYPES.map((t) => {
            const active = form.status === t.value;
            return (
              <button
                key={t.value}
                type="button"
                aria-pressed={active}
                onClick={() => setForm((f) => ({ ...f, status: t.value }))}
                className={`rounded-full py-2.5 text-sm font-semibold transition ${
                  active ? "bg-white text-ink shadow-sm" : "text-muted"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      <Field label="Title" htmlFor="title" error={errors.title}>
        <Input
          id="title"
          placeholder="e.g. Black Casio fx-991EX"
          value={form.title}
          onChange={set("title")}
        />
      </Field>

      <Field
        label="Description"
        htmlFor="description"
        error={errors.description}
        hint="Mention colour, brand and where exactly. Leave out one detail only the owner would know."
      >
        <Textarea
          id="description"
          rows={4}
          value={form.description}
          onChange={set("description")}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Category" htmlFor="category">
          <Select id="category" value={form.category} onChange={set("category")}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>

        <Field label="Location" htmlFor="location">
          <Select id="location" value={form.location} onChange={set("location")}>
            {LOCATIONS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        label={
          form.status === "found"
            ? "Date found"
            : form.status === "lost"
            ? "Date lost"
            : "Date"
        }
        htmlFor="occurred_on"
        error={errors.occurred_on}
      >
        <Input
          id="occurred_on"
          type="date"
          max={todayISO()}
          value={form.occurred_on}
          onChange={set("occurred_on")}
        />
      </Field>
    </>
  );
}

export default ItemFields;