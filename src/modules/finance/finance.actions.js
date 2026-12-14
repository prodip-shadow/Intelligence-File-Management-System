"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { errorResponse, successResponse } from "@/lib/response";
import {
  createBookingService,
  createInvoiceService,
  recordPaymentService,
  updateBookingService,
} from "./finance.service";

export async function createBookingAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.BOOKINGS_MANAGE);
    const data = await createBookingService(
      { organizationId: user.organizationId, actorName: user.name },
      input
    );
    revalidatePath("/dashboard/finance");
    revalidatePath(`/dashboard/cases/${data.caseId}`);
    revalidatePath("/dashboard/cases");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function updateBookingAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.BOOKINGS_MANAGE);
    const data = await updateBookingService(
      { organizationId: user.organizationId, actorName: user.name },
      input
    );
    revalidatePath("/dashboard/finance");
    revalidatePath(`/dashboard/cases/${data.caseId}`);
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function createInvoiceAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.FINANCE_MANAGE);
    const data = await createInvoiceService(
      { organizationId: user.organizationId, actorName: user.name },
      input
    );
    revalidatePath("/dashboard/finance");
    revalidatePath(`/dashboard/cases/${data.caseId}`);
    revalidatePath("/dashboard/cases");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function recordPaymentAction(input) {
  try {
    const { user } = await requirePermission(PERMISSIONS.FINANCE_MANAGE);
    const data = await recordPaymentService(
      { organizationId: user.organizationId, actorName: user.name },
      input
    );
    revalidatePath("/dashboard/finance");
    revalidatePath(`/dashboard/cases/${data.invoice.caseId}`);
    revalidatePath("/dashboard/cases");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}
