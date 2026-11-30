import { TriangleAlert } from "lucide-react";

import Button from "./Button";

function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-white px-6 py-16 text-center">
      {Icon && <Icon className="mx-auto mb-4 text-brand-500" size={36} />}
      <h3 className="text-lg font-bold tracking-tight">{title}</h3>
      {text && (
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{text}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ onRetry, text }) {
  return (
    <EmptyState
      icon={TriangleAlert}
      title="Something went wrong"
      text={text ?? "We couldn't load this. Check your connection and try again."}
      action={
        onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        )
      }
    />
  );
}

export default EmptyState;