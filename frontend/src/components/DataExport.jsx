import { useState } from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";

import { getMyData } from "../api/profile";
import { getErrorMessage } from "../lib/errors";
import Button from "./ui/Button";
import { useToast } from "./ui/Toast";

function saveAsFile(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "uom-lost-found-my-data.json";
  link.click();
  URL.revokeObjectURL(url);
}

function DataExport() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      saveAsFile(await getMyData());
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't get your data."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 rounded-card border border-line bg-white p-6">
      <h2 className="text-xl font-bold tracking-tight">Your data</h2>
      <p className="mt-1 text-sm text-muted">
        Download what's stored about you. See{" "}
        <Link to="/privacy" className="font-semibold text-brand-600 hover:underline">
          what we keep and why
        </Link>
        .
      </p>
      <Button
        variant="secondary"
        size="sm"
        className="mt-4"
        disabled={busy}
        onClick={download}
      >
        <Download size={16} />
        {busy ? "Preparing..." : "Download my data"}
      </Button>
    </section>
  );
}

export default DataExport;