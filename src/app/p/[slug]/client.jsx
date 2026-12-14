"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, LogIn, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { loginAction } from "@/modules/auth/auth.actions";
import { registerClientForAgencyAction } from "@/modules/portal/portal.actions";

export function AgencyPublicPortalClient({ agency }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState("register");
  const [error, setError] = useState("");

  const [regForm, setRegForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    passportNumber: "",
    passportExpiry: "",
    password: "",
  });

  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });

  const accentColor = agency.brandColor || "#0f172a";

  function handleRegister(e) {
    e.preventDefault();
    setError("");

    startTransition(async () => {
      const res = await registerClientForAgencyAction({
        agencySlug: agency.slug,
        ...regForm,
      });

      if (!res.success) {
        setError(res.message || "Unable to register.");
        return;
      }

      toast.success(`Welcome to ${agency.name}!`);
      router.push("/portal");
    });
  }

  function handleLogin(e) {
    e.preventDefault();
    setError("");

    startTransition(async () => {
      const res = await loginAction(loginForm);
      if (!res.success) {
        setError(res.message || "Invalid email or password.");
        return;
      }

      if (res.data?.requiresTwoFactor) {
        router.push("/login");
        return;
      }

      router.push(res.data?.user?.userType === "client" ? "/portal" : "/dashboard");
    });
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Agency Branded Header */}
      <header
        className="border-b border-white/10 text-white"
        style={{ backgroundColor: accentColor }}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            {agency.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={agency.logoUrl}
                alt={agency.name}
                className="size-10 rounded-lg bg-white/95 object-contain p-1"
              />
            ) : (
              <div className="flex size-10 items-center justify-center rounded-lg bg-white/20 text-sm font-semibold">
                {agency.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-base font-semibold">{agency.name}</h1>
              <p className="text-xs text-white/80">Client Self-Service Portal</p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs text-white/80 hover:text-white"
          >
            <ArrowLeft className="size-3.5" />
            Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 py-10">
        <div className="mb-4 grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={tab === "register" ? "default" : "outline"}
            onClick={() => {
              setTab("register");
              setError("");
            }}
          >
            <UserPlus />
            Client Registration
          </Button>
          <Button
            type="button"
            variant={tab === "login" ? "default" : "outline"}
            onClick={() => {
              setTab("login");
              setError("");
            }}
          >
            <LogIn />
            Client Sign In
          </Button>
        </div>

        <Card>
          <CardContent className="p-6">
            {error ? (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            {tab === "register" ? (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold">
                    Register with {agency.name}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Create your client account to request visa services and upload
                    documents.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="p-full-name">Full name</Label>
                  <Input
                    id="p-full-name"
                    value={regForm.fullName}
                    onChange={(e) =>
                      setRegForm({ ...regForm, fullName: e.target.value })
                    }
                    placeholder="As shown on passport"
                    disabled={isPending}
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="p-email">Email</Label>
                    <Input
                      id="p-email"
                      type="email"
                      value={regForm.email}
                      onChange={(e) =>
                        setRegForm({ ...regForm, email: e.target.value })
                      }
                      placeholder="you@example.com"
                      disabled={isPending}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="p-phone">Phone</Label>
                    <Input
                      id="p-phone"
                      value={regForm.phone}
                      onChange={(e) =>
                        setRegForm({ ...regForm, phone: e.target.value })
                      }
                      placeholder="01712345678"
                      disabled={isPending}
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="p-passport">Passport number</Label>
                    <Input
                      id="p-passport"
                      value={regForm.passportNumber}
                      onChange={(e) =>
                        setRegForm({
                          ...regForm,
                          passportNumber: e.target.value,
                        })
                      }
                      placeholder="Optional"
                      disabled={isPending}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="p-passport-expiry">Passport expiry</Label>
                    <Input
                      id="p-passport-expiry"
                      type="date"
                      value={regForm.passportExpiry}
                      onChange={(e) =>
                        setRegForm({
                          ...regForm,
                          passportExpiry: e.target.value,
                        })
                      }
                      disabled={isPending}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="p-password">Password</Label>
                  <Input
                    id="p-password"
                    type="password"
                    value={regForm.password}
                    onChange={(e) =>
                      setRegForm({ ...regForm, password: e.target.value })
                    }
                    placeholder="Minimum 8 characters"
                    disabled={isPending}
                    required
                  />
                </div>

                <Button type="submit" className="w-full" disabled={isPending}>
                  {isPending ? <Spinner /> : null}
                  Create Client Account
                </Button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold">Client Sign In</h2>
                  <p className="text-xs text-muted-foreground">
                    Access your active cases, checklists, and invoices.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="p-login-email">Email</Label>
                  <Input
                    id="p-login-email"
                    type="email"
                    value={loginForm.email}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, email: e.target.value })
                    }
                    placeholder="you@example.com"
                    disabled={isPending}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="p-login-password">Password</Label>
                  <Input
                    id="p-login-password"
                    type="password"
                    value={loginForm.password}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, password: e.target.value })
                    }
                    placeholder="Password"
                    disabled={isPending}
                    required
                  />
                </div>

                <Button type="submit" className="w-full" disabled={isPending}>
                  {isPending ? <Spinner /> : null}
                  Sign In
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
