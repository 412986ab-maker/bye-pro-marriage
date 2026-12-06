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

Deno.test("in-app notifications remain primary and push is disabled without provider approval", () => {
  const result = resolveNotificationChannels(base);
  if (!result.inApp || result.push || result.pushReason !== "PROVIDER_NOT_APPROVED") {
    throw new Error("Push must remain disabled until a provider is approved");
  }
});

Deno.test("push requires user opt-in, approved available provider and a registered device", () => {
  const cases = [
    [{ inAppEnabled: false, providerApproved: true }, false, true],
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

Deno.test("push payload contains only a generic pointer-safe envelope", () => {
  const result = buildSafePushPayload({
    notificationId: "10000000-0000-4000-8000-000000000001",
    category: "conversation",
    createdAt: "2026-12-06T09:00:00.000Z",
  });
  if (!result) throw new Error("Expected safe push payload");
  const serialized = JSON.stringify(result);
  for (const forbidden of ["message", "body_text", "photo", "sender", "recipient", "report", "token", "resource_id"]) {
    if (serialized.toLowerCase().includes(forbidden)) {
      throw new Error(`Push payload includes forbidden field marker: ${forbidden}`);
    }
  }
  if (result.body !== "لديك تحديث جديد. افتح التطبيق للاطلاع عليه.") {
    throw new Error("Push content must remain generic");
  }
});

Deno.test("invalid notification IDs and timestamps do not produce push payloads", () => {
  if (buildSafePushPayload({
    notificationId: "not-a-uuid",
    category: "safety_case",
    createdAt: "2026-12-06T09:00:00.000Z",
  }) !== null) throw new Error("Malformed ID accepted");
  if (buildSafePushPayload({
    notificationId: "10000000-0000-4000-8000-000000000001",
    category: "safety_case",
    createdAt: "not-a-date",
  }) !== null) throw new Error("Malformed timestamp accepted");
});
