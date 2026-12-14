import { Suspense } from "react";
import { Spinner } from "@/components/ui/spinner";

function PortalLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Spinner className="size-6 text-muted-foreground" />
    </div>
  );
}

export default function PortalLayout({ children }) {
  return (
    <Suspense fallback={<PortalLoadingFallback />}>{children}</Suspense>
  );
}
