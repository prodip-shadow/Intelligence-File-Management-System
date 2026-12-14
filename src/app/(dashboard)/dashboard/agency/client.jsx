"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Palette } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { updateOrganizationBrandingAction } from "@/modules/organization/organization.actions";

export function AgencyBrandingClient({ organization }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    name: organization.name || "",
    slug: organization.slug || "",
    currency: organization.currency || "BDT",
    logoUrl: organization.logoUrl || "",
    brandColor: organization.brandColor || "#0f172a",
  });

  function handleSubmit(e) {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateOrganizationBrandingAction(form);
      if (!res.success) {
        toast.error(res.message || "Unable to update branding.");
        return;
      }
      toast.success("Agency branding updated.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Agency Branding
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure your white-label portal slug, logo, brand color, and currency.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Palette className="size-4 text-muted-foreground" />
              Workspace &amp; Portal Settings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="org-name">Agency name</Label>
                <Input
                  id="org-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  disabled={isPending}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="org-slug">Portal slug</Label>
                  <Input
                    id="org-slug"
                    value={form.slug}
                    onChange={(e) =>
                      setForm({ ...form, slug: e.target.value.toLowerCase() })
                    }
                    disabled={isPending}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Portal URL: /p/{form.slug || "your-slug"}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="org-currency">Currency</Label>
                  <Input
                    id="org-currency"
                    value={form.currency}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        currency: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="BDT"
                    disabled={isPending}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="org-logo">Logo URL</Label>
                <Input
                  id="org-logo"
                  type="url"
                  value={form.logoUrl}
                  onChange={(e) =>
                    setForm({ ...form, logoUrl: e.target.value })
                  }
                  placeholder="https://example.com/logo.png"
                  disabled={isPending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="org-color">Brand accent color</Label>
                <div className="flex items-center gap-3">
                  <input
                    id="org-color-picker"
                    type="color"
                    value={
                      /^#[0-9a-fA-F]{6}$/.test(form.brandColor)
                        ? form.brandColor
                        : "#0f172a"
                    }
                    onChange={(e) =>
                      setForm({ ...form, brandColor: e.target.value })
                    }
                    disabled={isPending}
                    className="h-9 w-12 cursor-pointer rounded border border-border bg-background p-1"
                  />
                  <Input
                    id="org-color"
                    value={form.brandColor}
                    onChange={(e) =>
                      setForm({ ...form, brandColor: e.target.value })
                    }
                    placeholder="#0f172a"
                    disabled={isPending}
                    required
                  />
                </div>
              </div>

              <Button type="submit" disabled={isPending}>
                {isPending ? <Spinner /> : null}
                Save branding
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Client Portal Header Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-hidden rounded-lg border border-border">
              <div
                className="flex items-center gap-3 px-4 py-4 text-white"
                style={{
                  backgroundColor: /^#[0-9a-fA-F]{6}$/.test(form.brandColor)
                    ? form.brandColor
                    : "#0f172a",
                }}
              >
                {form.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.logoUrl}
                    alt={form.name || "Agency Logo"}
                    className="size-9 rounded-md bg-white/90 object-contain p-1"
                  />
                ) : (
                  <div className="flex size-9 items-center justify-center rounded-md bg-white/20 text-sm font-semibold">
                    {(form.name || "A").slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold">
                    {form.name || "Agency Name"}
                  </p>
                  <p className="text-xs text-white/80">
                    Client Self-Service Portal
                  </p>
                </div>
              </div>
              <div className="bg-card p-4 text-xs text-muted-foreground">
                Shareable URL:{" "}
                <span className="font-mono text-foreground">
                  /p/{form.slug || "agency"}
                </span>{" "}
                • Default Currency:{" "}
                <span className="font-mono text-foreground">
                  {form.currency || "BDT"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
