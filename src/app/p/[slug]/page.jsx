import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getPublicAgencyBySlug } from "@/modules/portal/portal.service";
import { AgencyPublicPortalClient } from "./client";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const agency = await getPublicAgencyBySlug(slug);
  return {
    title: agency ? `${agency.name} — Client Portal` : "Agency Not Found",
  };
}

export default async function PublicAgencyPortalPage({ params }) {
  const { slug } = await params;
  const agency = await getPublicAgencyBySlug(slug);

  if (!agency) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <Card className="w-full max-w-md text-center">
          <CardContent className="space-y-4 p-8">
            <h1 className="text-xl font-semibold">Agency Portal Not Found</h1>
            <p className="text-sm text-muted-foreground">
              The agency portal link &ldquo;/p/{slug}&rdquo; does not exist or
              has been moved.
            </p>
            <Link href="/" className={buttonVariants({ variant: "default" })}>
              Return Home
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <AgencyPublicPortalClient agency={agency} />;
}
