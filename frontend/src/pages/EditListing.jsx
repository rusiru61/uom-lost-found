import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Lock, PackageSearch } from "lucide-react";

import { getListing, updateListing, uploadListingImage } from "../api/listings";
import ImagePicker from "../components/ImagePicker";
import ListingFields from "../components/ListingFields";
import Button from "../components/ui/Button";
import EmptyState, { ErrorState } from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { getErrorMessage } from "../lib/errors";
import { listingPayload } from "../lib/listings";
import { optimizedImage } from "../lib/images";
import { validateListing } from "../lib/validation";

function EditListing() {
  useDocumentTitle("Edit listing");
  const { listingId } = useParams();
  const { userId } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [listing, setListing] = useState(null);
  const [form, setForm] = useState(null);
  const [image, setImage] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState(null); // null | "notfound" | "error"
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getListing(listingId)
      .then((data) => {
        if (cancelled) return;
        setListing(data);
        setForm({
          title: data.title,
          description: data.description,
          category: data.category,
          condition: data.condition,
          price: String(data.price),
          kind: data.kind ?? "sale",
          location: data.location,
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
  }, [listingId, reloadKey]);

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
        title="Listing not found"
        text="It may have been removed, or the link is wrong."
        action={<Button to="/marketplace">Browse the marketplace</Button>}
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

  if (listing.seller_id !== userId) {
    return (
      <EmptyState
        icon={Lock}
        title="You can only edit your own listings"
        action={<Button to={`/marketplace/${listingId}`}>Back to the listing</Button>}
      />
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const next = validateListing(form);
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      await updateListing(listingId, listingPayload(form));

      let imageProblem = "";
      if (image) {
        try {
          await uploadListingImage(listingId, image);
        } catch (err) {
          imageProblem = getErrorMessage(err, "Try adding it again.");
        }
      }

      if (imageProblem) {
        toast.error(`Changes saved, but the photo didn't upload. ${imageProblem}`);
      } else {
        toast.success("Changes saved");
      }

      navigate(`/marketplace/${listingId}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't save your changes. Try again."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        to={`/marketplace/${listingId}`}
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft size={16} />
        Back to the listing
      </Link>

      <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">
        Edit listing
      </h1>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 space-y-5 rounded-card border border-line bg-white p-6 md:p-8"
      >
        <ListingFields form={form} setForm={setForm} errors={errors} />

        <ImagePicker
          onChange={setImage}
          currentUrl={optimizedImage(listing.image_url, 800)}
        />

        <div className="flex gap-3">
          <Button type="submit" size="lg" disabled={saving} className="flex-1">
            {saving ? "Saving..." : "Save changes"}
          </Button>
          <Button to={`/marketplace/${listingId}`} variant="secondary" size="lg">
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

export default EditListing;