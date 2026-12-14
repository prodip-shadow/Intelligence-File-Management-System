"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireClient, setSessionCookie } from "@/lib/auth-guard";
import { errorResponse, successResponse } from "@/lib/response";
import {
  createClientServiceRequestService,
  registerClientForAgencyService,
  uploadClientChecklistDocumentService,
} from "./portal.service";

async function getRequestMetadata() {
  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for");
  const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : null;
  const userAgent = headerStore.get("user-agent") || null;
  return { ipAddress, userAgent };
}

export async function registerClientForAgencyAction(input) {
  try {
    const meta = await getRequestMetadata();
    const result = await registerClientForAgencyService(input, meta);
    await setSessionCookie(result.sessionToken, result.expiresAt);
    revalidatePath("/portal");
    return successResponse({ user: result.user });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function createClientServiceRequestAction(input) {
  try {
    const { user } = await requireClient();
    const data = await createClientServiceRequestService(user, input);
    revalidatePath("/portal");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function uploadClientChecklistDocumentAction(formData) {
  try {
    const { user } = await requireClient();
    const itemId = formData.get("itemId");
    const file = formData.get("file");
    const data = await uploadClientChecklistDocumentService(user, {
      itemId,
      file,
    });
    revalidatePath("/portal");
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}
