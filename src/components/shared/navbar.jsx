import { Suspense } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth-guard";
import { APP_CONFIG } from "@/lib/config";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Capabilities", href: "/#capabilities" },
  { label: "Sectors", href: "/#sectors" },
  { label: "Demo Portal", href: "/p/skyline-travels" },
];

async function NavbarAuthActions() {
  const user = await getCurrentUser().catch(() => null);

  if (user) {
    const targetHref = user.userType === "client" ? "/portal" : "/dashboard";
    return (
      <Link
        href={targetHref}
        className={cn(buttonVariants({ variant: "default", size: "default" }), "px-4")}
      >
        {user.userType === "client" ? "Client Portal" : "Dashboard"}
      </Link>
    );
  }

  return (
    <>
      <Link
        href="/login"
        className={cn(
          buttonVariants({ variant: "ghost", size: "default" }),
          "text-muted-foreground hover:text-foreground"
        )}
      >
        Sign in
      </Link>
      <Link
        href="/sign-up"
        className={cn(buttonVariants({ variant: "default", size: "default" }), "px-4")}
      >
        Register Agency
      </Link>
    </>
  );
}

function NavbarAuthFallback() {
  return (
    <div className="flex items-center gap-2">
      <Skeleton className="h-9 w-16" />
      <Skeleton className="h-9 w-28" />
    </div>
  );
}

export function Navbar() {
  const brandName =
    APP_CONFIG.name === "Next JS Template" ? "IFMS" : APP_CONFIG.name;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-6 sm:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-foreground transition-opacity hover:opacity-85"
          >
            <BrandLogo size={24} alt={brandName} priority />
            <span>{brandName}</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-6 sm:flex">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <nav aria-label="Account" className="flex items-center gap-2">
          <ThemeToggle />
          <Suspense fallback={<NavbarAuthFallback />}>
            <NavbarAuthActions />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
