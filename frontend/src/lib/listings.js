/** The listing form keeps price as text; the API wants a number. */
export function listingPayload(form) {
  return {
    ...form,
    title: form.title.trim(),
    description: form.description.trim(),
    price: Number(form.price),
  };
}