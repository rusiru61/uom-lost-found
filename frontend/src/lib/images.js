/** Ask Cloudinary for a smaller, automatically optimised version of an image. */
export function optimizedImage(url, width = 600) {
  if (!url || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
}

const HEIC_TYPES = ["image/heic", "image/heif"];

/** iPhone photos. Many systems report no type for them, so the file name counts too. */
export function isHeic(file) {
  return HEIC_TYPES.includes(file.type) || /\.(heic|heif)$/i.test(file.name);
}