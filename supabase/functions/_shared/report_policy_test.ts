import { evaluateReportSubmission } from "./report_policy.ts";

const base = {
  reporterAccountId: "member-a",
  targetAccountId: "member-b",
  resourceId: "profile-reference-1",
  resourceReferenceAuthorized: true,
  category: "harassment_threats",
  narrativeLength: 120,
  hasAttachments: false,
  authUserVerified: true,
  policyAvailable: true,
  moderationCoverageReady: true,
  rateControlAvailable: true,
  rateAllowed: true,
  urgentRateControlAvailable: true,
  urgentRateAllowed: true,
};

Deno.test("valid report is an allegation receipt and never an automatic sanction", () => {
  const result = evaluateReportSubmission(base);
  if (
    !result.allowed ||
    result.receiptStatus !== "received" ||
    result.automatedSanction !== false ||
    result.aiMayClassifyOrPrioritizeOnly !== true ||
    result.attachmentsAccepted !== false
  ) throw new Error("Report intake must not become proof or an automated sanction");
});

Deno.test("authentication, reporter identity, category and resource reference fail safely", () => {
  const cases = [
    [{ authUserVerified: false }, "AUTH_NOT_VERIFIED"],
    [{ reporterAccountId: null }, "INVALID_REPORTER"],
    [{ reporterAccountId: "member-b" }, "INVALID_REPORTER"],
    [{ category: "unknown_category" }, "INVALID_CATEGORY"],
    [{ resourceReferenceAuthorized: false }, "RESOURCE_UNAVAILABLE"],
    [{ resourceId: null }, "INVALID_REPORTER"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateReportSubmission({ ...base, ...override });
    if (result.allowed || result.reason !== expected) {
      throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
    }
  }
});

Deno.test("report intake fails closed without policy, staffed coverage or rate-control state", () => {
  const cases = [
    [{ policyAvailable: false }, "POLICY_UNAVAILABLE"],
    [{ moderationCoverageReady: false }, "MODERATION_COVERAGE_UNAVAILABLE"],
    [{ rateControlAvailable: false }, "RATE_CONTROL_UNAVAILABLE"],
    [{ rateAllowed: false }, "RATE_LIMITED"],
    [{ narrativeLength: 1201 }, "NARRATIVE_TOO_LONG"],
    [{ narrativeLength: -1 }, "INVALID_NARRATIVE_LENGTH"],
    [{ hasAttachments: true }, "ATTACHMENTS_NOT_SUPPORTED"],
    [{ hasAttachments: undefined }, "ATTACHMENTS_NOT_SUPPORTED"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateReportSubmission({ ...base, ...override });
    if (result.allowed || result.reason !== expected) {
      throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
    }
  }
});

Deno.test("urgent safety reports use a dedicated priority lane instead of bypassing rate control", () => {
  const result = evaluateReportSubmission({
    ...base,
    category: "urgent_safety_concern",
    rateAllowed: false,
    urgentRateControlAvailable: true,
    urgentRateAllowed: true,
  });
  if (!result.allowed || result.automatedSanction) {
    throw new Error("An urgent report with available priority capacity should reach human review");
  }
});

Deno.test("urgent safety lane fails closed when its independent rate control is missing or exhausted", () => {
  const cases = [
    [{ urgentRateControlAvailable: false }, "URGENT_RATE_CONTROL_UNAVAILABLE"],
    [{ urgentRateControlAvailable: null }, "URGENT_RATE_CONTROL_UNAVAILABLE"],
    [{ urgentRateControlAvailable: undefined }, "URGENT_RATE_CONTROL_UNAVAILABLE"],
    [{ urgentRateAllowed: false }, "URGENT_RATE_LIMITED"],
    [{ urgentRateAllowed: null }, "URGENT_RATE_LIMITED"],
    [{ urgentRateAllowed: undefined }, "URGENT_RATE_LIMITED"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateReportSubmission({
      ...base, category: "urgent_safety_concern", ...override,
    });
    if (result.allowed || result.reason !== expected) {
      throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
    }
  }
});

Deno.test("the approved report taxonomy is bounded and known", () => {
  const categories = [
    "impersonation_identity", "suspected_underage", "financial_fraud",
    "harassment_threats", "prohibited_content_behavior", "spam_automation_abuse",
    "urgent_safety_concern",
  ];
  for (const category of categories) {
    const result = evaluateReportSubmission({ ...base, category });
    if (!result.allowed) throw new Error(`Approved category rejected: ${category}`);
  }
});


Deno.test("report intake rejects blank, padded and non-string identifiers", () => {
  const cases = [
    [{ reporterAccountId: " " }, "INVALID_REPORTER"],
    [{ reporterAccountId: " member-a " }, "INVALID_REPORTER"],
    [{ targetAccountId: " " }, "INVALID_REPORTER"],
    [{ resourceId: " " }, "INVALID_REPORTER"],
    [{ reporterAccountId: 7 as never }, "INVALID_REPORTER"],
    [{ category: null as never }, "INVALID_CATEGORY"],
  ] as const;
  for (const [override, expected] of cases) {
    const result = evaluateReportSubmission({ ...base, ...override });
    if (result.allowed || result.reason !== expected) {
      throw new Error(`Expected ${expected}: ${JSON.stringify(result)}`);
    }
  }
});
