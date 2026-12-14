"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { ALL_PERMISSIONS } from "@/lib/permissions";
import {
  createRoleAction,
  deleteRoleAction,
  updateRoleAction,
} from "@/modules/roles/roles.actions";
import {
  createStaffMemberAction,
  updateStaffRoleAction,
} from "@/modules/team/team.actions";

const PERMISSION_LABELS = {
  "clients:view": "View Clients",
  "clients:manage": "Manage Clients",
  "cases:view": "View Cases",
  "cases:manage": "Manage Cases",
  "documents:verify": "Verify Documents",
  "bookings:manage": "Manage Bookings",
  "finance:view": "View Finance",
  "finance:manage": "Manage Finance",
  "team:manage": "Manage Team & Roles",
  "settings:manage": "Manage Settings",
};

export function TeamClient({ initialStaff, initialRoles, currentUserId }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState("staff");

  // Staff dialog state
  const [staffDialogOpen, setStaffDialogOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    roleId: initialRoles[0]?.id ? String(initialRoles[0].id) : "",
  });

  // Role dialog state
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleForm, setRoleForm] = useState({
    name: "",
    permissions: [],
  });

  function openCreateStaff() {
    const defaultRole =
      initialRoles.find((r) => !r.isOwner) || initialRoles[0] || null;
    setStaffForm({
      name: "",
      email: "",
      phone: "",
      password: "",
      roleId: defaultRole ? String(defaultRole.id) : "",
    });
    setStaffDialogOpen(true);
  }

  function handleCreateStaff(e) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createStaffMemberAction({
        ...staffForm,
        roleId: Number(staffForm.roleId),
      });
      if (!res.success) {
        toast.error(res.message || "Unable to add staff member.");
        return;
      }
      toast.success("Staff member added.");
      setStaffDialogOpen(false);
      router.refresh();
    });
  }

  function handleStaffRoleChange(staffId, roleId) {
    startTransition(async () => {
      const res = await updateStaffRoleAction({
        staffId,
        roleId: Number(roleId),
      });
      if (!res.success) {
        toast.error(res.message || "Unable to update staff role.");
        return;
      }
      toast.success("Staff role updated.");
      router.refresh();
    });
  }

  function openCreateRole() {
    setEditingRole(null);
    setRoleForm({ name: "", permissions: [] });
    setRoleDialogOpen(true);
  }

  function openEditRole(role) {
    setEditingRole(role);
    setRoleForm({
      name: role.name,
      permissions: Array.isArray(role.permissions) ? role.permissions : [],
    });
    setRoleDialogOpen(true);
  }

  function togglePermission(permission) {
    setRoleForm((prev) => {
      const exists = prev.permissions.includes(permission);
      return {
        ...prev,
        permissions: exists
          ? prev.permissions.filter((p) => p !== permission)
          : [...prev.permissions, permission],
      };
    });
  }

  function handleSaveRole(e) {
    e.preventDefault();
    startTransition(async () => {
      const res = editingRole
        ? await updateRoleAction({
            roleId: editingRole.id,
            name: roleForm.name,
            permissions: roleForm.permissions,
          })
        : await createRoleAction({
            name: roleForm.name,
            permissions: roleForm.permissions,
          });

      if (!res.success) {
        toast.error(res.message || "Unable to save role.");
        return;
      }
      toast.success(editingRole ? "Role updated." : "Role created.");
      setRoleDialogOpen(false);
      router.refresh();
    });
  }

  function handleDeleteRole(role) {
    startTransition(async () => {
      const res = await deleteRoleAction(role.id);
      if (!res.success) {
        toast.error(res.message || "Unable to delete role.");
        return;
      }
      toast.success(`Deleted role "${role.name}".`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Team &amp; Roles</h1>
          <p className="text-sm text-muted-foreground">
            Manage agency staff members and custom role-based permissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === "staff" ? "default" : "outline"}
            onClick={() => setActiveTab("staff")}
          >
            <Users />
            Staff Members
          </Button>
          <Button
            variant={activeTab === "roles" ? "default" : "outline"}
            onClick={() => setActiveTab("roles")}
          >
            <ShieldCheck />
            Custom Roles
          </Button>
        </div>
      </div>

      {activeTab === "staff" ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-base">
              Staff Members ({initialStaff.length})
            </CardTitle>
            <Button onClick={openCreateStaff} disabled={initialRoles.length === 0}>
              <Plus />
              Add staff
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-3 pe-4 text-start font-medium">Name</th>
                    <th className="py-3 pe-4 text-start font-medium">Email</th>
                    <th className="py-3 pe-4 text-start font-medium">Phone</th>
                    <th className="py-3 pe-4 text-start font-medium">Role</th>
                    <th className="py-3 text-end font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {initialStaff.map((member) => {
                    const isSelfOwner =
                      member.id === currentUserId && member.isOwner;
                    return (
                      <tr key={member.id} className="hover:bg-muted/40">
                        <td className="py-3 pe-4 font-medium text-foreground">
                          {member.name}
                          {member.id === currentUserId ? (
                            <span className="ms-2 text-xs text-muted-foreground">
                              (You)
                            </span>
                          ) : null}
                        </td>
                        <td className="py-3 pe-4 text-muted-foreground">
                          {member.email}
                        </td>
                        <td className="py-3 pe-4 text-muted-foreground">
                          {member.phone || "—"}
                        </td>
                        <td className="py-3 pe-4">
                          <select
                            aria-label={`Role for ${member.name}`}
                            value={member.roleId ? String(member.roleId) : ""}
                            disabled={isPending || isSelfOwner}
                            onChange={(e) =>
                              handleStaffRoleChange(member.id, e.target.value)
                            }
                            className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/20 dark:bg-input/30"
                          >
                            {!member.roleId ? (
                              <option value="">Unassigned</option>
                            ) : null}
                            {initialRoles.map((role) => (
                              <option key={role.id} value={String(role.id)}>
                                {role.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 text-end">
                          <Badge variant="outline">{member.status}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-base">
              Custom Roles ({initialRoles.length})
            </CardTitle>
            <Button onClick={openCreateRole}>
              <Plus />
              Create role
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {initialRoles.map((role) => {
              const perms = Array.isArray(role.permissions)
                ? role.permissions
                : [];
              return (
                <div
                  key={role.id}
                  className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        {role.name}
                      </span>
                      {role.isOwner ? (
                        <Badge>Owner</Badge>
                      ) : (
                        <Badge variant="outline">
                          {perms.length} permission{perms.length === 1 ? "" : "s"}
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {perms.map((p) => (
                        <Badge key={p} variant="secondary" className="text-[11px]">
                          {PERMISSION_LABELS[p] || p}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditRole(role)}
                      disabled={isPending}
                    >
                      <Pencil />
                      Edit
                    </Button>
                    {!role.isOwner ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteRole(role)}
                        disabled={isPending}
                      >
                        <Trash2 className="text-destructive" />
                        Delete
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Add Staff Dialog */}
      <Dialog open={staffDialogOpen} onOpenChange={setStaffDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add staff member</DialogTitle>
            <DialogDescription>
              Create a staff account scoped to your agency workspace.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateStaff} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="staff-name">Full name</Label>
              <Input
                id="staff-name"
                value={staffForm.name}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, name: e.target.value })
                }
                placeholder="Staff member name"
                disabled={isPending}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="staff-email">Email</Label>
              <Input
                id="staff-email"
                type="email"
                value={staffForm.email}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, email: e.target.value })
                }
                placeholder="staff@agency.com"
                disabled={isPending}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="staff-phone">Phone</Label>
                <Input
                  id="staff-phone"
                  value={staffForm.phone}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, phone: e.target.value })
                  }
                  placeholder="Optional"
                  disabled={isPending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="staff-role">Role</Label>
                <select
                  id="staff-role"
                  value={staffForm.roleId}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, roleId: e.target.value })
                  }
                  disabled={isPending}
                  required
                  className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:border-white/20 dark:bg-input/30"
                >
                  {initialRoles.map((role) => (
                    <option key={role.id} value={String(role.id)}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="staff-password">Temporary password</Label>
              <Input
                id="staff-password"
                type="password"
                value={staffForm.password}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, password: e.target.value })
                }
                placeholder="Minimum 8 characters"
                disabled={isPending}
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStaffDialogOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? <Spinner /> : null}
                Create staff
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create / Edit Role Dialog */}
      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingRole ? "Edit role" : "Create custom role"}
            </DialogTitle>
            <DialogDescription>
              Select the granular permissions granted to this role.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveRole} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="role-name">Role name</Label>
              <Input
                id="role-name"
                value={roleForm.name}
                onChange={(e) =>
                  setRoleForm({ ...roleForm, name: e.target.value })
                }
                placeholder="e.g. Visa Counsellor"
                disabled={isPending}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Permissions</Label>
              <div className="grid grid-cols-1 gap-2 rounded-lg border border-border p-3 sm:grid-cols-2">
                {ALL_PERMISSIONS.map((permission) => {
                  const checked = editingRole?.isOwner
                    ? true
                    : roleForm.permissions.includes(permission);
                  return (
                    <label
                      key={permission}
                      className="flex cursor-pointer items-center gap-2 text-xs text-foreground"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isPending || Boolean(editingRole?.isOwner)}
                        onChange={() => togglePermission(permission)}
                        className="size-4 rounded border-border accent-primary"
                      />
                      <span>{PERMISSION_LABELS[permission] || permission}</span>
                    </label>
                  );
                })}
              </div>
              {editingRole?.isOwner ? (
                <p className="text-xs text-muted-foreground">
                  The Owner role always retains all permissions.
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRoleDialogOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? <Spinner /> : null}
                {editingRole ? "Save changes" : "Create role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
