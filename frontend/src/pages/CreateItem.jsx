import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ImagePlus } from "lucide-react";

import { createItem, uploadItemImage } from "../api/items";
import Button from "../components/ui/Button";
import { Field, Input, Select, Textarea } from "../components/ui/Field";
import { useToast } from "../components/ui/Toast";
import { CATEGORIES, LOCATIONS } from "../lib/constants";

const MAX_IMAGE_MB = 5;

const TYPES = [
  { value: "lost", label: "I lost something" },
  { value: "found", label: "I found something" },
];

function errorMessage(err) {
  const detail = err.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  return "Couldn't post the item. Try again.";
}

function CreateItem() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: CATEGORIES[0],
    location: LOCATIONS[0],
    status: "lost",
    verification_question: "",
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Free the preview URL when it changes or the page closes
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  function handleImageChange(e) {
    const file = e.target.files[0];
    e.target.value = ""; // lets the same file be picked again later
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrors((er) => ({ ...er, image: "Use a JPEG, PNG or WebP image." }));
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setErrors((er) => ({
        ...er,
        image: `Image must be smaller than ${MAX_IMAGE_MB} MB.`,
      }));
      return;
    }

    setErrors((er) => ({ ...er, image: undefined }));
    setImage(file);
    setPreview(URL.createObjectURL(file));
  }

  function removeImage() {
    setImage(null);
    setPreview(null);
  }

  function validate() {
    const next = {};
    if (!form.title.trim()) next.title = "Add a short title.";
    if (!form.description.trim()) next.description = "Describe the item.";
    const q = form.verification_question.trim();
    if (form.status === "found" && q && q.length < 5) {
      next.verification_question = "Make the question a bit longer.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const { verification_question, ...rest } = form;
      const question = verification_question.trim();

      const item = await createItem({
        ...rest,
        title: form.title.trim(),
        description: form.description.trim(),
        ...(form.status === "found" && question
          ? { verification_question: question }
          : {}),
      });

      let imageProblem = "";
      if (image && item.item_id) {
        try {
          await uploadItemImage(item.item_id, image);
        } catch (err) {
          imageProblem = err.response?.data?.detail;
          if (typeof imageProblem !== "string") imageProblem = "Try adding it again.";
        }
      }

      if (imageProblem) {
        toast.error(`Item posted, but the photo didn't upload. ${imageProblem}`);
      } else {
        toast.success("Item posted");
      }

      navigate(item.item_id ? `/items/${item.item_id}` : "/browse");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
        Post an item
      </h1>
      <p className="mt-2 text-muted">
        The more detail you add, the faster it finds its owner.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 space-y-5 rounded-card border border-line bg-white p-6 md:p-8"
      >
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
              {CATEGORIES.map((c) => (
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

        {form.status === "found" && (
          <Field
            label="Verification question (optional)"
            htmlFor="verification_question"
            error={errors.verification_question}
            hint="Ask something only the owner would know, like what sticker is on the back. Claimants must answer it."
          >
            <Input
              id="verification_question"
              maxLength={200}
              placeholder="e.g. What sticker is on the back?"
              value={form.verification_question}
              onChange={set("verification_question")}
            />
          </Field>
        )}

        <Field label="Photo (optional)" htmlFor="item-image" error={errors.image}>
          <input
            id="item-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
            className="peer sr-only"
          />

          {preview ? (
            <div className="relative">
              <img
                src={preview}
                alt="Selected item preview"
                className="h-56 w-full rounded-2xl border border-line object-cover"
              />
              <Button
                variant="secondary"
                size="sm"
                className="absolute right-3 top-3"
                onClick={removeImage}
              >
                Remove
              </Button>
            </div>
          ) : (
            <label
              htmlFor="item-image"
              className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-line px-4 py-10 text-sm text-muted transition hover:border-brand-500/50 hover:bg-brand-50 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500"
            >
              <ImagePlus className="text-brand-500" size={28} />
              Choose a photo (max {MAX_IMAGE_MB} MB)
            </label>
          )}
        </Field>

        <Button type="submit" size="lg" disabled={loading} className="w-full">
          {loading ? "Posting..." : "Post item"}
        </Button>
      </form>
    </div>
  );
}

export default CreateItem;