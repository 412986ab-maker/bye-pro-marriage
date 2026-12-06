export type NotificationCategory =
  | "marriage_request"
  | "conversation"
  | "media_consent"
  | "account_security"
  | "safety_case";

const ALLOWED_NOTIFICATION_CATEGORIES = new Set<NotificationCategory>([
  "marriage_request", "conversation", "media_consent", "account_security", "safety_case",
]);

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
  pushReason?: "INVALID_CATEGORY" | "USER_DISABLED" | "PROVIDER_NOT_APPROVED" | "PROVIDER_UNAVAILABLE" | "DEVICE_NOT_REGISTERED";
}>;

/** In-app is the primary channel; push is strictly opt-in and provider-gated. */
export function resolveNotificationChannels(input: NotificationChannelInput): NotificationChannels {
  if (!input || typeof input !== "object" ||
      !ALLOWED_NOTIFICATION_CATEGORIES.has(input.category as NotificationCategory)) {
    return { inApp: false, push: false, pushReason: "INVALID_CATEGORY" };
  }
  const inApp = input.inAppEnabled === true;
  if (input.pushEnabled !== true) return { inApp, push: false, pushReason: "USER_DISABLED" };
  if (input.providerApproved !== true) return { inApp, push: false, pushReason: "PROVIDER_NOT_APPROVED" };
  if (input.providerAvailable !== true) return { inApp, push: false, pushReason: "PROVIDER_UNAVAILABLE" };
  if (input.deviceTokenRegistered !== true) return { inApp, push: false, pushReason: "DEVICE_NOT_REGISTERED" };
  return { inApp, push: true };
}

export type SafePushInput = Readonly<{
  notificationId: string;
  createdAt: string;
}>;

export type SafePushPayload = Readonly<{
  title: "ميثاق للزواج";
  body: "لديك تحديث جديد. افتح التطبيق للاطلاع عليه.";
  data: Readonly<{
    notification_id: string;
    created_at: string;
  }>;
}>;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Generic push contains no relationship category, member identity or resource detail. */
export function buildSafePushPayload(input: SafePushInput): SafePushPayload | null {
  if (!input || typeof input !== "object" ||
      typeof input.notificationId !== "string" || !UUID_PATTERN.test(input.notificationId) ||
      typeof input.createdAt !== "string" || !input.createdAt.trim()) return null;
  const created = Date.parse(input.createdAt);
  if (!Number.isFinite(created)) return null;
  return {
    title: "ميثاق للزواج",
    body: "لديك تحديث جديد. افتح التطبيق للاطلاع عليه.",
    data: {
      notification_id: input.notificationId,
      created_at: new Date(created).toISOString(),
    },
  };
}
