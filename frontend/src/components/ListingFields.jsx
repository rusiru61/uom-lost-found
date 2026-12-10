import { CONDITIONS, LISTING_CATEGORIES, LOCATIONS } from "../lib/constants";
import { Field, Input, Select, Textarea } from "./ui/Field";

function ListingFields({ form, setForm, errors = {} }) {
  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <>
      <Field label="Title" htmlFor="title" error={errors.title}>
        <Input
          id="title"
          placeholder="e.g. Engineering Mathematics textbook"
          value={form.title}
          onChange={set("title")}
        />
      </Field>

      <Field
        label="Description"
        htmlFor="description"
        error={errors.description}
        hint="Mention the edition or model, what's included and any wear."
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
            {LISTING_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>

        <Field label="Condition" htmlFor="condition">
          <Select id="condition" value={form.condition} onChange={set("condition")}>
            {CONDITIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Price (Rs)"
          htmlFor="price"
          error={errors.price}
          hint="Enter 0 to give it away for free."
        >
          <Input
            id="price"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            placeholder="1500"
            value={form.price}
            onChange={set("price")}
          />
        </Field>

        <Field label="Pickup location" htmlFor="location">
          <Select id="location" value={form.location} onChange={set("location")}>
            {LOCATIONS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </Select>
        </Field>
      </div>
    </>
  );
}

export default ListingFields;