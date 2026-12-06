import {
  buildSafePushPayload,
  resolveNotificationChannels,
} from "./notification_policy.ts";

const base = {
  category: "conversation" as const,
  inAppEnabled: true,
  pushEnabled: true,
  providerApproved: false,
  providerAvailable: true,
  deviceTokenRegistered: true,
};

Deno.test("in-app and push preferences are independent; push stays off without provider approval", () => {
  const result = resolveNotificationChannels(base);
  if (!result.inApp || result.push || result.pushReason !== "PROVIDER_NOT_APPROVED") {
    throw new Error("Push must remain disabled until a provider is approved");
  }
  const pushOnly = resolveNotificationChannels({ ...base, inAppEnabled: false, providerApproved: true });
  if (pushOnly.inApp || !pushOnly.push) throw new Error("Independent push preference was not respected");
});

Deno.test("push requires user opt-in, approved available provider and a registered device", () => {
  const cases = [
    [{ pushEnabled: false, providerApproved: true }, true, false],
    [{ providerApproved: false }, true, false],
    [{ providerAvailable: false, providerApproved: true }, true, false],
    [{ deviceTokenRegistered: false, providerApproved: true }, true, false],
  ] as const;
  for (const [override, inApp, push] of cases) {
    const result = resolveNotificationChannels({ ...base, ...override });
    if (result.inApp !== inApp || result.push !== push) {
      throw new Error("Notification channel gate did not enforce independent opt-in/provider readiness");
    }
  }
  const enabled = resolveNotificationChannels({ ...base, providerApproved: true });
  if (!enabled.inApp || !enabled.push) throw new Error("Fully approved opted-in push did not enable");
});

Deno.test("push payload contains only a generic notification pointer and timestamp", () => {
  const result = buildSafePushPayload({
    notificationId: "10000000-0000-4000-8000-000000000001",
    createdAt: "2026-12-06T09:00:00.000Z",
  });
  if (!result) throw new Error("Expected safe push payload");
  const serialized = JSON.stringify(result).toLowerCase();
  for (const forbidden of ["message", "photo", "sender", "recipient", "report", "token", "resource_id", "category", "conversation", "safety_case"]) {
    if (serialized.includes(forbidden)) throw new Error(`Push payload includes forbidden content: ${forbidden}`);
  }
  if (result.body !== "لديك تحديث جديد. افتح التطبيق للاطلاع عليه.") {
    throw new Error("Push content must remain generic");
  }
  const dataKeys = Object.keys(result.data).sort().join(",");
  if (dataKeys !== "created_at,notification_id") throw new Error("Push data must contain only the neutral notification pointer/time");
});

Deno.test("invalid notification IDs and timestamps do not produce push payloads", () => {
  if (buildSafePushPayload({
    notificationId: "not-a-uuid",
    createdAt: "2026-12-06T09:00:00.000Z",
  }) !== null) throw new Error("Malformed ID accepted");
  if (buildSafePushPayload({
    notificationId: "10000000-0000-4000-8000-000000000001",
    createdAt: "not-a-date",
  }) !== null) throw new Error("Malformed timestamp accepted");
});


Deno.test("unknown notification categories enable neither channel", () => {
  const invalid = resolveNotificationChannels({
    ...base, category: "unknown_category" as never, providerApproved: true,
  });
  if (invalid.inApp || invalid.push || invalid.pushReason !== "INVALID_CATEGORY") {
    throw new Error("Unknown notification category enabled a delivery channel");
  }
});

Deno.test("push payload builder rejects non-string IDs/timestamps and malformed inputs", () => {
  for (const input of [
    { notificationId: 7, createdAt: "2026-12-06T09:00:00.000Z" },
    { notificationId: "10000000-0000-4000-8000-000000000001", createdAt: 123 },
    null,
  ]) {
    if (buildSafePushPayload(input as never) !== null) {
      throw new Error("Malformed push input produced a payload");
    }
  }
});
