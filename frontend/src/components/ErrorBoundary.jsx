import { Component } from "react";
import { TriangleAlert } from "lucide-react";

import Button from "./ui/Button";
import EmptyState from "./ui/EmptyState";

class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <EmptyState
          icon={TriangleAlert}
          title="Something went wrong"
          text="The page failed to load. Reloading usually fixes it."
          action={
            <Button onClick={() => window.location.reload()}>Reload page</Button>
          }
        />
      </div>
    );
  }
}

export default ErrorBoundary;