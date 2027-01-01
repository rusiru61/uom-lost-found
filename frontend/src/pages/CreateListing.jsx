import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { createListing, uploadListingImage } from "../api/listings";
import ImagePicker from "../components/ImagePicker";
import ListingFields from "../components/ListingFields";
import Button from "../components/ui/Button";
import { useToast } from "../components/ui/Toast";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { LISTING_CATEGORIES, LOCATIONS } from "../lib/constants";
import { getErrorMessage } from "../lib/errors";
import { listingPayload } from "../lib/listings";
import { validateListing } from "../lib/validation";

function CreateListing() {
  useDocumentTitle("Sell or lend");
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: LISTING_CATEGORIES[0],
    condition: "good",
    price: "",
    kind: "sale",
    location: LOCATIONS[0],
  });
  const [image, setImage] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    const next = validateListing(form);
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      const created = await createListing(listingPayload(form));

      let imageProblem = "";
      if (image) {
        try {
          await uploadListingImage(created.listing_id, image);
        } catch (err) {
          imageProblem = getErrorMessage(err, "Try adding it again.");
        }
      }

      if (imageProblem) {
        toast.error(`Listing posted, but the photo didn't upload. ${imageProblem}`);
      } else {
        toast.success("Listing posted");
      }

      navigate(`/marketplace/${created.listing_id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't post the listing. Try again."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
        Sell or lend
      </h1>
      <p className="mt-2 text-muted">
        Books, calculators, hostel items. A clear photo helps it sell faster.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 space-y-5 rounded-card border border-line bg-white p-6 md:p-8"
      >
        <ListingFields form={form} setForm={setForm} errors={errors} chooseKind />

        <ImagePicker onChange={setImage} />

        <Button type="submit" size="lg" disabled={loading} className="w-full">
          {loading ? "Posting..." : "Post listing"}
        </Button>
      </form>
    </div>
  );
}

export default CreateListing;