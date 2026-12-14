"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { requestPlanUpgradeAction } from "@/modules/organization/organization.actions";

function UsageMeter({ label, used, limit }) {
  const isUnlimited = limit === null || limit === undefined;
  const percent = isUnlimited
    ? 15
    : Math.min(100, Math.round((used / Math.max(1, limit)) * 100));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="font-mono text-muted-foreground">
          {used} / {isUnlimited ? "Unlimited" : limit}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full ${
            !isUnlimited && percent >= 90 ? "bg-destructive" : "bg-primary"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export function BillingClient({ billing }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { plan, limits, usage, allPlans } = billing;

  function handleSelectPlan(targetPlan) {
    startTransition(async () => {
      const res = await requestPlanUpgradeAction({ plan: targetPlan });
      if (!res.success) {
        toast.error(res.message || "Unable to update subscription plan.");
        return;
      }
      toast.success(`Switched to ${targetPlan.toUpperCase()} plan.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Billing &amp; Usage Quota
          </h1>
          <p className="text-sm text-muted-foreground">
            Monitor active workspace usage and manage your subscription tier.
          </p>
        </div>

        <Badge className="w-fit capitalize">{limits.label} Plan</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="size-4 text-muted-foreground" />
            Current Quota Usage
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <UsageMeter
            label="Staff Seats"
            used={usage.staffSeats}
            limit={limits.staff}
          />
          <UsageMeter
            label="Active Cases"
            used={usage.activeCases}
            limit={limits.cases}
          />
          <UsageMeter
            label="Uploaded Checklist Files"
            used={usage.uploadedFiles}
            limit={limits.files}
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {Object.values(allPlans).map((tier) => {
          const isCurrent = tier.key === plan;
          return (
            <Card
              key={tier.key}
              className={isCurrent ? "border-primary ring-1 ring-primary/30" : ""}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{tier.label}</CardTitle>
                  {isCurrent ? <Badge>Current</Badge> : null}
                </div>
                <p className="text-sm font-medium text-muted-foreground">
                  {tier.priceLabel}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-xs text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 text-primary" />
                    {tier.staff === null ? "Unlimited" : tier.staff} Staff Seats
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 text-primary" />
                    {tier.cases === null ? "Unlimited" : tier.cases} Active Cases
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 text-primary" />
                    {tier.files === null ? "Unlimited" : tier.files} Uploaded Files
                  </li>
                </ul>

                <Button
                  className="w-full"
                  variant={isCurrent ? "outline" : "default"}
                  disabled={isCurrent || isPending}
                  onClick={() => handleSelectPlan(tier.key)}
                >
                  {isPending ? <Spinner /> : null}
                  {isCurrent ? "Active Plan" : `Switch to ${tier.label}`}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
