import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Lock, PackageSearch } from "lucide-react";
import { todayISO } from "../lib/dates";

import { getItem, updateItem, uploadItemImage } from "../api/items";
import ImagePicker from "../components/ImagePicker";
import ItemFields from "../components/ItemFields";
import Button from "../components/ui/Button";
import EmptyState, { ErrorState } from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../lib/errors";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { optimizedImage } from "../lib/images";

function EditItem() {
  useDocumentTitle("Edit item");
  const { itemId } = useParams();
  const { userId } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [item, setItem] = useState(null);
  const [form, setForm] = useState(null);
  const [image, setImage] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState(null); // null | "notfound" | "error"
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getItem(itemId)
      .then((data) => {
        if (cancelled) return;
        setItem(data);
        setForm({
          title: data.title,
          description: data.description,
          category: data.category,
          location: data.location,
          status: data.status,
          occurred_on: data.occurred_on ?? data.created_at?.slice(0, 10) ?? todayISO(),
        });
      })
      .catch((err) => {
        if (cancelled) return;
        const code = err.response?.status;
        setFailure([400, 404, 422].includes(code) ? "notfound" : "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [itemId, reloadKey]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-96 w-full rounded-card" />
      </div>
    );
  }

  if (failure === "notfound") {
    return (
      <EmptyState
        icon={PackageSearch}
        title="Item not found"
        text="It may have been removed, or the link is wrong."
        action={<Button to="/browse">Browse items</Button>}
      />
    );
  }

  if (failure === "error") {
    return (
      <ErrorState
        onRetry={() => {
          setFailure(null);
          setLoading(true);
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }

  if (item.created_by !== userId) {
    return (
      <EmptyState
        icon={Lock}
        title="You can only edit your own items"
        action={<Button to={`/items/${itemId}`}>Back to the item</Button>}
      />
    );
  }

  function validate() {
    const next = {};
    if (!form.title.trim()) next.title = "Add a short title.";
    if (!form.description.trim()) next.description = "Describe the item.";
    if (!form.occurred_on) next.occurred_on = "Pick a date.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await updateItem(itemId, {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
      });

      let imageProblem = "";
      if (image) {
        try {
          await uploadItemImage(itemId, image);
        } catch (err) {
          imageProblem = getErrorMessage(err, "Try adding it again.");
        }
      }

      if (imageProblem) {
        toast.error(`Changes saved, but the photo didn't upload. ${imageProblem}`);
      } else {
        toast.success("Changes saved");
      }

      navigate(`/items/${itemId}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't save your changes. Try again."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        to={`/items/${itemId}`}
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft size={16} />
        Back to the item
      </Link>

      <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">
        Edit item
      </h1>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 space-y-5 rounded-card border border-line bg-white p-6 md:p-8"
      >
        <ItemFields
          form={form}
          setForm={setForm}
          errors={errors}
          showStatus={item.status !== "resolved"}
        />

        {item.verification_question && (
          <div className="rounded-2xl bg-brand-50 px-4 py-3 text-sm">
            <p className="text-xs font-semibold text-brand-600">
              Verification question (can't be changed)
            </p>
            <p className="mt-0.5">{item.verification_question}</p>
          </div>
        )}

        <ImagePicker onChange={setImage} currentUrl={optimizedImage(item.image_url, 800)} />

        <div className="flex gap-3">
          <Button type="submit" size="lg" disabled={saving} className="flex-1">
            {saving ? "Saving..." : "Save changes"}
          </Button>
          <Button to={`/items/${itemId}`} variant="secondary" size="lg">
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

export default EditItem;