/** Ask Cloudinary for a smaller, automatically optimised version of an image. */
export function optimizedImage(url, width = 600) {
  if (!url || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
}