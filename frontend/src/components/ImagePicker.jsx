import { useEffect, useState } from "react";
import { ImagePlus, ImageUp } from "lucide-react";

import { isHeic } from "../lib/images";
import Button from "./ui/Button";
import { Field } from "./ui/Field";

const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

/**
 * onChange receives the chosen File, or null when the choice is undone.
 * currentUrl shows an existing photo (edit pages).
 */
function ImagePicker({ onChange, currentUrl = null, maxMb = 5 }) {
  const [picked, setPicked] = useState(null); // { url, name }, url is null for HEIC
  const [error, setError] = useState("");

  // Free the preview address when it changes or the page closes
  useEffect(() => {
    return () => {
      if (picked?.url) URL.revokeObjectURL(picked.url);
    };
  }, [picked]);

  function handleChange(e) {
    const file = e.target.files[0];
    e.target.value = ""; // lets the same file be picked again later
    if (!file) return;

    const heic = isHeic(file);

    if (!heic && !ALLOWED.includes(file.type)) {
      setError("Use a JPEG, PNG, WebP or HEIC photo.");
      return;
    }
    if (file.size > maxMb * 1024 * 1024) {
      setError(`Image must be smaller than ${maxMb} MB.`);
      return;
    }

    setError("");
    setPicked({ url: heic ? null : URL.createObjectURL(file), name: file.name });
    onChange(file);
  }

  function undo() {
    setPicked(null);
    onChange(null);
  }

  const shown = picked ? picked.url : currentUrl;

  return (
    <Field label="Photo (optional)" htmlFor="item-image" error={error}>
      <input
        id="item-image"
        type="file"
        accept={ACCEPT}
        onChange={handleChange}
        className="peer sr-only"
      />

      {picked || currentUrl ? (
        <div className="relative">
          {shown ? (
            <img
              src={shown}
              alt="Item photo"
              className="h-56 w-full rounded-2xl border border-line object-cover"
            />
          ) : (
            <div className="flex h-56 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-brand-50 px-4 text-center">
              <ImageUp className="text-brand-500" size={32} />
              <p className="max-w-full truncate text-sm font-semibold">{picked.name}</p>
              <p className="text-xs text-muted">
                HEIC photo selected. It will be converted when you post.
              </p>
            </div>
          )}

          <div className="absolute right-3 top-3 flex gap-2">
            <label
              htmlFor="item-image"
              className="cursor-pointer rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold transition hover:bg-brand-50"
            >
              Replace
            </label>
            {picked && (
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