/** Shown on hidden content, which only its owner and a few others can still open. */
function HiddenNotice() {
  return (
    <p className="mb-4 rounded-2xl border border-amber-400 bg-white px-4 py-3 text-sm text-amber-700">
      Hidden while an admin checks it. It doesn't appear to the public.
    </p>
  );
}

export default HiddenNotice;