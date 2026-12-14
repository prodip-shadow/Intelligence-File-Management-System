"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Check,
  Copy,
  FileCheck2,
  Link2,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CASE_STAGE_LABELS } from "@/lib/checklist-presets";

function formatMoney(amount, currency = "BDT") {
  return `${currency} ${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DashboardOverviewClient({ overview }) {
  const {
    organization,
    kpis,
    recentCases,
    recentAuditLogs,
    operationalInsights,
  } = overview;
  const [copied, setCopied] = useState(false);

  const currency = organization.currency || "BDT";
  const portalPath = `/p/${organization.slug}`;

  async function handleCopyPortalLink() {
    try {
      const fullUrl = `${window.location.origin}${portalPath}`;
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast.success("Client portal link copied.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {organization.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            Executive workspace overview, operational alerts, and activity.
          </p>
        </div>

        <Badge variant="outline" className="w-fit capitalize">
          {organization.sector} • {organization.plan} plan
        </Badge>
      </div>

      {/* Phase 2 Modular Workspace Preview for Education / Legal */}
      {organization.sector === "education" ||
      organization.sector === "legal" ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="size-4 text-primary" />
              {organization.sector === "education"
                ? "Education Consultancy Workspace (Phase 2 Preview)"
                : "Law Firm / Legal Practice Workspace (Phase 2 Preview)"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {organization.sector === "education"
              ? "Student admission tracking and university offer checklists are scheduled for Phase 2. Core client directory, document vault, invoicing, and team RBAC tools are active now."
              : "Legal matter tracking and court hearing schedules are scheduled for Phase 2. Core client directory, document vault, invoicing, and team RBAC tools are active now."}
          </CardContent>
        </Card>
      ) : null}

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Active Clients
            </CardTitle>
            <Users className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{kpis.activeClientsCount}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Ongoing Visa Cases
            </CardTitle>
            <Briefcase className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{kpis.activeCasesCount}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Pending Doc Reviews
            </CardTitle>
            <FileCheck2 className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {kpis.pendingDocReviewsCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Revenue vs. Dues
            </CardTitle>
            <Wallet className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-0.5">
            <p className="font-mono text-base font-semibold text-emerald-600 dark:text-emerald-400">
              {formatMoney(kpis.collectedRevenue, currency)}
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              Due: {formatMoney(kpis.outstandingDues, currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Shareable Client Portal Link */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
              <Link2 className="size-4 text-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium">Branded Client Portal Link</p>
              <p className="font-mono text-xs text-muted-foreground">
                {portalPath}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleCopyPortalLink}>
              {copied ? <Check /> : <Copy />}
              {copied ? "Copied" : "Copy link"}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              render={<Link href={portalPath} />}
            >
              Open portal
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Operational Insights + Recent Cases */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="size-4 text-amber-500" />
              Smart Operational Insights ({operationalInsights.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {operationalInsights.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No urgent passport, stalled case, or unpaid travel alerts right now.
              </p>
            ) : (
              <div className="space-y-2.5">
                {operationalInsights.slice(0, 8).map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-border p-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            alert.severity === "high"
                              ? "destructive"
                              : "outline"
                          }
                          className="text-[11px]"
                        >
                          {alert.severity}
                        </Badge>
                        <span className="text-xs font-medium text-foreground">
                          {alert.title}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {alert.message}
                      </p>
                    </div>

                    <Link
                      href={alert.link}
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      View
                      <ArrowRight className="size-3" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Visa Cases</CardTitle>
            <Link
              href="/dashboard/cases"
              className="text-xs font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {recentCases.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No visa cases created yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentCases.map((c) => (
                  <Link
                    key={c.id}
                    href={`/dashboard/cases/${c.id}`}
                    className="flex items-center justify-between rounded-lg border border-border p-3 hover:bg-muted/40"
                  >
                    <div>
                      <p className="font-mono text-xs font-semibold text-primary">
                        {c.caseNumber}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {c.clientName} • {c.destinationCountry} ({c.caseType})
                      </p>
                    </div>
                    <Badge variant="outline">
                      {CASE_STAGE_LABELS[c.stage] || c.stage}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Audit Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="size-4 text-muted-foreground" />
            Recent Audit Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recentAuditLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No audit activity recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {recentAuditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col justify-between gap-1 py-2.5 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="font-medium text-foreground">
                      {log.actorName}
                    </span>{" "}
                    <span className="font-mono text-[11px] text-muted-foreground">
                      [{log.action}]
                    </span>{" "}
                    <span className="text-muted-foreground">{log.details}</span>
                  </div>
                  <span className="shrink-0 text-muted-foreground">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
