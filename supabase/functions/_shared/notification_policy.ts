export type NotificationCategory =
  | "marriage_request"
  | "conversation"
  | "media_consent"
  | "account_security"
  | "safety_case";

export type NotificationChannelInput = Readonly<{
  category: NotificationCategory;
  inAppEnabled: boolean;
  pushEnabled: boolean;
  providerApproved: boolean;
  providerAvailable: boolean;
  deviceTokenRegistered: boolean;
}>;

export type NotificationChannels = Readonly<{
  inApp: boolean;
  push: boolean;
  pushReason?: "USER_DISABLED" | "PROVIDER_NOT_APPROVED" | "PROVIDER_UNAVAILABLE" | "DEVICE_NOT_REGISTERED";
}>;

/** In-app is the primary channel; push is strictly opt-in and provider-gated. */
export function resolveNotificationChannels(input: NotificationChannelInput): NotificationChannels {
  const inApp = input.inAppEnabled === true;
  if (!inApp) return { inApp: false, push: false, pushReason: "USER_DISABLED" };
  if (input.pushEnabled !== true) return { inApp: true, push: false, pushReason: "USER_DISABLED" };
  if (input.providerApproved !== true) return { inApp: true, push: false, pushReason: "PROVIDER_NOT_APPROVED" };
  if (input.providerAvailable !== true) return { inApp: true, push: false, pushReason: "PROVIDER_UNAVAILABLE" };
  if (input.deviceTokenRegistered !== true) return { inApp: true, push: false, pushReason: "DEVICE_NOT_REGISTERED" };
  return { inApp: true, push: true };
}

export type SafePushInput = Readonly<{
  notificationId: string;
  category: NotificationCategory;
  createdAt: string;
}>;

export type SafePushPayload = Readonly<{
  title: "ميثاق للزواج";
  body: "لديك تحديث جديد. افتح التطبيق للاطلاع عليه.";
  data: Readonly<{
    notification_id: string;
    category: NotificationCategory;
    created_at: string;
  }>;
}>;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Build a deliberately content-free push. Resource pointers, member identities,
 * message text, photo references, report details and access tokens are excluded.
 * Opening an in-app item must re-authorize the current resource access.
 */
export function buildSafePushPayload(input: SafePushInput): SafePushPayload | null {
  if (!UUID_PATTERN.test(input.notificationId)) return null;
  const created = Date.parse(input.createdAt);
  if (!Number.isFinite(created)) return null;
  return {
    title: "ميثاق للزواج",
    body: "لديك تحديث جديد. افتح التطبيق للاطلاع عليه.",
    data: {
      notification_id: input.notificationId,
      category: input.category,
      created_at: new Date(created).toISOString(),
    },
  };
}
