import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { todayISO } from "../lib/dates";

import { createItem, uploadItemImage } from "../api/items";
import ImagePicker from "../components/ImagePicker";
import ItemFields from "../components/ItemFields";
import Button from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import { useToast } from "../components/ui/Toast";
import { CATEGORIES, LOCATIONS } from "../lib/constants";
import { getErrorMessage } from "../lib/errors";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

function CreateItem() {
  useDocumentTitle("Post an item");	
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: CATEGORIES[0],
    location: LOCATIONS[0],
    status: "lost",
    occurred_on: todayISO(),
    verification_question: "",
  });
  const [image, setImage] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const next = {};
    if (!form.title.trim()) next.title = "Add a short title.";
    if (!form.description.trim()) next.description = "Describe the item.";

    const q = form.verification_question.trim();
    if (form.status === "found" && q && q.length < 5) {
      next.verification_question = "Make the question a bit longer.";
    }

    if (!form.occurred_on) next.occurred_on = "Pick a date.";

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
          imageProblem = getErrorMessage(err, "Try adding it again.");
        }
      }

      if (imageProblem) {
        toast.error(`Item posted, but the photo didn't upload. ${imageProblem}`);
      } else {
        toast.success("Item posted");
      }

      navigate(item.item_id ? `/items/${item.item_id}` : "/browse");
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't post the item. Try again."));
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
        <ItemFields form={form} setForm={setForm} errors={errors} />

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
              onChange={(e) =>
                setForm((f) => ({ ...f, verification_question: e.target.value }))
              }
            />
          </Field>
        )}

        <ImagePicker onChange={setImage} />

        <Button type="submit" size="lg" disabled={loading} className="w-full">
          {loading ? "Posting..." : "Post item"}
        </Button>
      </form>
    </div>
  );
}

export default CreateItem;