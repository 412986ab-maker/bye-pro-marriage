import { resolveAccountCapabilities } from "./account_capabilities.ts";

Deno.test("active account receives the normal member capability set", () => {
  const result = resolveAccountCapabilities("active");
  if (
    result.status !== "active" ||
    !result.canReadOwnAccount ||
    !result.canReadOwnProfile ||
    !result.canManageOwnBlocks ||
    !result.canUpdateOwnProfile ||
    !result.canDiscoverMembers ||
    !result.canCreateMarriageRequests ||
    !result.canReadConversations ||
    !result.canSendMessages ||
    !result.canAccessGrantedMedia
  ) {
    throw new Error("Active account must receive the complete member capability set");
  }
});

Deno.test("restricted account retains self-read only and cannot start member interactions", () => {
  const result = resolveAccountCapabilities("restricted");
  if (!result.canReadOwnAccount || !result.canReadOwnProfile || !result.canManageOwnBlocks) {
    throw new Error("Restricted account must retain self-read and own-block safety access");
  }
  if (
    result.canUpdateOwnProfile ||
    result.canDiscoverMembers ||
    result.canCreateMarriageRequests ||
    result.canReadConversations ||
    result.canSendMessages ||
    result.canAccessGrantedMedia
  ) {
    throw new Error("Restricted account received a capability that is not explicitly allowed");
  }
});

Deno.test("suspended account cannot discover, interact, write or access shared media", () => {
  const result = resolveAccountCapabilities("suspended");
  if (!result.canReadOwnAccount || !result.canReadOwnProfile || !result.canManageOwnBlocks) {
    throw new Error("Suspended account must retain self-read and own-block safety access");
  }
  if (
    result.canUpdateOwnProfile ||
    result.canDiscoverMembers ||
    result.canCreateMarriageRequests ||
    result.canReadConversations ||
    result.canSendMessages ||
    result.canAccessGrantedMedia
  ) {
    throw new Error("Suspended account retained a prohibited member capability");
  }
});

Deno.test("closed account receives no member capabilities", () => {
  const result = resolveAccountCapabilities("closed");
  if (
    result.canReadOwnAccount ||
    result.canReadOwnProfile ||
    result.canManageOwnBlocks ||
    result.canUpdateOwnProfile ||
    result.canDiscoverMembers ||
    result.canCreateMarriageRequests ||
    result.canReadConversations ||
    result.canSendMessages ||
    result.canAccessGrantedMedia
  ) {
    throw new Error("Closed account must be denied all member capabilities");
  }
});

Deno.test("missing and unknown account states fail closed", () => {
  for (const status of [null, undefined, "", "pending", "ACTIVE", "deleted"]) {
    const result = resolveAccountCapabilities(status);
    if (
      result.status !== "unknown" ||
      result.canReadOwnAccount ||
      result.canReadOwnProfile ||
      result.canManageOwnBlocks ||
      result.canUpdateOwnProfile ||
      result.canDiscoverMembers ||
      result.canCreateMarriageRequests ||
      result.canReadConversations ||
      result.canSendMessages ||
      result.canAccessGrantedMedia
    ) {
      throw new Error(`Unknown status ${String(status)} did not fail closed`);
    }
  }
});
