import Button from "../components/ui/Button";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

function NotFound() {
  useDocumentTitle("Page not found");	
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h1 className="text-5xl font-extrabold tracking-tight">Page not found</h1>
      <p className="mt-4 text-muted">
        This page doesn't exist or has moved. Browse the latest items instead.
      </p>
      <Button to="/browse" className="mt-8">
        Browse items
      </Button>
    </div>
  );
}

export default NotFound;
