import { useEffect, useState } from "react";
import { ImagePlus } from "lucide-react";

import Button from "./ui/Button";
import { Field } from "./ui/Field";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

/**
 * onChange receives the chosen File, or null when the choice is undone.
 * currentUrl shows an existing photo (edit page).
 */
function ImagePicker({ onChange, currentUrl = null, maxMb = 5 }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");

  // Free the preview URL when it changes or the page closes
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function handleChange(e) {
    const file = e.target.files[0];
    e.target.value = ""; // lets the same file be picked again later
    if (!file) return;

    if (!ALLOWED.includes(file.type)) {
      setError("Use a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > maxMb * 1024 * 1024) {
      setError(`Image must be smaller than ${maxMb} MB.`);
      return;
    }

    setError("");
    setPreview(URL.createObjectURL(file));
    onChange(file);
  }

  function undo() {
    setPreview(null);
    onChange(null);
  }

  const shown = preview || currentUrl;

  return (
    <Field label="Photo (optional)" htmlFor="item-image" error={error}>
      <input
        id="item-image"
        type="file"
        accept={ALLOWED.join(",")}
        onChange={handleChange}
        className="peer sr-only"
      />

      {shown ? (
        <div className="relative">
          <img
            src={shown}
            alt="Item photo"
            className="h-56 w-full rounded-2xl border border-line object-cover"
          />
          <div className="absolute right-3 top-3 flex gap-2">
            <label
              htmlFor="item-image"
              className="cursor-pointer rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold transition hover:bg-brand-50"
            >
              Replace
            </label>
            {preview && (
              <Button variant="secondary" size="sm" onClick={undo}>
                {currentUrl ? "Undo" : "Remove"}
              </Button>
            )}
          </div>
        </div>
      ) : (
        <label
          htmlFor="item-image"
          className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-line px-4 py-10 text-sm text-muted transition hover:border-brand-500/50 hover:bg-brand-50 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500"
        >
          <ImagePlus className="text-brand-500" size={28} />
          Choose a photo (max {maxMb} MB)
        </label>
      )}
    </Field>
  );
}

export default ImagePicker;