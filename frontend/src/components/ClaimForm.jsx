import { useState } from "react";

import { createClaim } from "../api/claims";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../lib/errors";
import Button from "./ui/Button";
import { Field, Input, Textarea } from "./ui/Field";
import { useToast } from "./ui/Toast";

const card = "rounded-card border border-line bg-white p-6 md:p-8";

function ClaimForm({ itemId, resolved = false, question = null }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const [proof, setProof] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [answer, setAnswer] = useState("");

  if (resolved) {
    return (
      <div className={card}>
        <h2 className="text-xl font-bold tracking-tight">Claims are closed</h2>
        <p className="mt-1 text-sm text-muted">
          This item has already been returned to its owner.
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className={card}>
        <h2 className="text-xl font-bold tracking-tight">Is this yours?</h2>
        <p className="mt-1 text-sm text-muted">
          Log in with your university account to send a claim.
        </p>
        <Button to="/login" className="mt-5">
          Log in to claim
        </Button>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className={card}>
        <h2 className="text-xl font-bold tracking-tight">Claim sent</h2>
        <p className="mt-1 text-sm text-muted">
          The person who posted this item will review your claim.
        </p>
      </div>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!proof.trim() || (question && !answer.trim())) return;

    setLoading(true);
    try {
      await createClaim(itemId, {
        proof: proof.trim(),
        ...(question ? { answer: answer.trim() } : {}),
      });
      toast.success("Claim sent");
      setSubmitted(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't send your claim. Try again."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={card}>
      <h2 className="text-xl font-bold tracking-tight">Is this yours?</h2>
      <p className="mt-1 text-sm text-muted">
        Describe details only the real owner would know.
      </p>

      {question && (
        <div className="mt-5">
          <Field
            label={question}
            htmlFor="claim-answer"
            hint="The finder asked this to check you're the owner."
          >
            <Input
              id="claim-answer"
              maxLength={500}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
            />
          </Field>
        </div>
      )}

      <div className="mt-5">
        <Field label="Proof of ownership" htmlFor="claim-proof">
          <Textarea
            id="claim-proof"
            rows={4}
            value={proof}
            onChange={(e) => setProof(e.target.value)}
            placeholder="e.g. A scratch near the battery cover and my initials inside"
          />
        </Field>
      </div>

      <Button
        type="submit"
        disabled={loading || !proof.trim() || (question && !answer.trim())}
        className="mt-5"
      >
        {loading ? "Sending..." : "Send claim"}
      </Button>
    </form>
  );
}

export default ClaimForm;