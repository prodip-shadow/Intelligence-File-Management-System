"use client";

import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  Scale,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CAPABILITIES = [
  {
    title: "Visa Case Pipeline & Checklists",
    description:
      "Country-specific document checklists, immutable stage history, and live Visa Readiness & Rejection Risk Scoring.",
    icon: Briefcase,
  },
  {
    title: "Magic-Byte Document Vault",
    description:
      "Inspects binary file signatures (PDF, JPEG, PNG) on upload to block spoofed files and streamline staff verification.",
    icon: FileCheck2,
  },
  {
    title: "Bookings, Ledger & PDF Receipts",
    description:
      "Track flight and hotel margins with loss alerts, issue sequential invoices, block overpayments, and export branded PDFs.",
    icon: Wallet,
  },
  {
    title: "Multi-Tenant Isolation & RBAC",
    description:
      "Strict organization scoping, agency-defined custom roles with 10 granular permissions, and white-label client portals.",
    icon: ShieldCheck,
  },
];

const SECTORS = [
  {
    title: "Travel & Visa Agencies",
    status: "Active MVP",
    active: true,
    description:
      "Complete operational suite: client self-service portal, case pipeline, bookings, invoicing, and decision intelligence.",
    icon: Briefcase,
  },
  {
    title: "Education Consultancies",
    status: "Registration Ready",
    active: false,
    description:
      "Workspace registration, custom RBAC, client vault, and billing active now with university offer tracking in Phase 2.",
    icon: GraduationCap,
  },
  {
    title: "Law Firms & Legal Practices",
    status: "Registration Ready",
    active: false,
    description:
      "Workspace registration, custom RBAC, client vault, and billing active now with legal matter tracking in Phase 2.",
    icon: Scale,
  },
];

const PREVIEW_DOCS = [
  {
    name: "Passport Bio Page",
    mime: "application/pdf",
    status: "Verified",
    verified: true,
  },
  {
    name: "Bank Statement (6 Months)",
    mime: "application/pdf",
    status: "Verified",
    verified: true,
  },
  {
    name: "University Offer Letter",
    mime: "application/pdf",
    status: "Uploaded",
    verified: false,
  },
];

export function HomeLandingClient() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Split Hero */}
      <section className="mx-auto grid w-full max-w-[1200px] grid-cols-1 items-center gap-12 px-6 py-12 sm:px-8 lg:grid-cols-12 lg:py-20">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            <span>Multi-Tenant B2B Case &amp; Document Platform</span>
          </div>

          <h1 className="text-3xl font-medium tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
            Case pipelines, verified documents, and client portals in one workspace
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
            Built for travel &amp; visa agencies, education consultancies, and law
            firms. Replace scattered spreadsheets with isolated agency workspaces,
            magic-byte document checks, and branded client portals.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/sign-up"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "h-10 px-5 text-sm font-medium"
              )}
            >
              Register Agency Workspace
              <ArrowRight className="size-4 stroke-[1.5]" />
            </Link>
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-10 px-5 text-sm font-medium"
              )}
            >
              Sign in
            </Link>
          </div>
        </div>

        {/* Product Workspace Preview Moment */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="flex items-center justify-between border-b border-border bg-muted/40 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-foreground">
                  TRV-2026-001
                </span>
                <span className="text-xs text-muted-foreground">
                  Canada • Student Visa
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                92% Ready
              </span>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="text-xs text-muted-foreground">Passport</p>
                  <p className="mt-1 font-mono text-sm font-medium tabular-nums text-foreground">
                    365d valid
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="text-xs text-muted-foreground">Booking</p>
                  <p className="mt-1 font-mono text-sm font-medium text-foreground">
                    EK-585 PNR
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="text-xs text-muted-foreground">Balance Due</p>
                  <p className="mt-1 font-mono text-sm font-medium tabular-nums text-foreground">
                    BDT 0.00
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Document Vault Checklist
                </p>
                <div className="divide-y divide-border rounded-lg border border-border bg-background">
                  {PREVIEW_DOCS.map((doc) => (
                    <div
                      key={doc.name}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2
                          className={cn(
                            "size-4 shrink-0 stroke-[1.5]",
                            doc.verified
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-muted-foreground"
                          )}
                        />
                        <span className="font-medium text-foreground">
                          {doc.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
                          {doc.mime}
                        </span>
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 text-[11px] font-medium",
                            doc.verified
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {doc.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section
        id="capabilities"
        className="border-t border-border bg-muted/20 py-14"
      >
        <div className="mx-auto w-full max-w-[1200px] space-y-8 px-6 sm:px-8">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl font-medium tracking-tight text-foreground">
              Built for operational clarity
            </h2>
            <p className="text-sm text-muted-foreground">
              Every agency runs in an isolated workspace with deterministic
              readiness checks and tamper-proof audit logs.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-4 rounded-xl border border-border bg-card p-6"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
                    <Icon className="size-4 stroke-[1.5]" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-medium text-foreground">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Supported Sectors */}
      <section id="sectors" className="border-t border-border py-14">
        <div className="mx-auto w-full max-w-[1200px] space-y-8 px-6 sm:px-8">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl font-medium tracking-tight text-foreground">
              Multi-sector architecture
            </h2>
            <p className="text-sm text-muted-foreground">
              Select your agency sector during workspace registration.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {SECTORS.map((sector) => {
              const Icon = sector.icon;
              return (
                <div
                  key={sector.title}
                  className="space-y-3 rounded-xl border border-border bg-card p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Icon className="size-4 stroke-[1.5] text-muted-foreground" />
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          sector.active
                            ? "bg-emerald-500"
                            : "bg-muted-foreground/40"
                        )}
                      />
                      {sector.status}
                    </span>
                  </div>
                  <h3 className="text-base font-medium text-foreground">
                    {sector.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {sector.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
