export type KnownAccountStatus = "active" | "restricted" | "suspended" | "closed";

export type AccountCapabilities = Readonly<{
  status: KnownAccountStatus | "unknown";
  canReadOwnAccount: boolean;
  canReadOwnProfile: boolean;
  canManageOwnBlocks: boolean;
  canUpdateOwnProfile: boolean;
  canDiscoverMembers: boolean;
  canCreateMarriageRequests: boolean;
  canReadConversations: boolean;
  canSendMessages: boolean;
  canAccessGrantedMedia: boolean;
}>;

const DENY_ALL: AccountCapabilities = Object.freeze({
  status: "unknown",
  canReadOwnAccount: false,
  canReadOwnProfile: false,
  canManageOwnBlocks: false,
  canUpdateOwnProfile: false,
  canDiscoverMembers: false,
  canCreateMarriageRequests: false,
  canReadConversations: false,
  canSendMessages: false,
  canAccessGrantedMedia: false,
});

/**
 * Central server-side capability map for account lifecycle enforcement.
 *
 * "restricted" and "suspended" retain minimal self-read plus their own block
 * management as a narrowly scoped safety action. They receive no other member
 * interaction or profile-write capabilities. "closed" and every unknown
 * value fail closed. This helper is pure: callers must load status from the
 * trusted account row, never from a request body or client-controlled claim.
 */
export function resolveAccountCapabilities(
  rawStatus: string | null | undefined,
): AccountCapabilities {
  switch (rawStatus) {
    case "active":
      return Object.freeze({
        status: "active",
        canReadOwnAccount: true,
        canReadOwnProfile: true,
        canManageOwnBlocks: true,
        canUpdateOwnProfile: true,
        canDiscoverMembers: true,
        canCreateMarriageRequests: true,
        canReadConversations: true,
        canSendMessages: true,
        canAccessGrantedMedia: true,
      });
    case "restricted":
      return Object.freeze({
        status: "restricted",
        canReadOwnAccount: true,
        canReadOwnProfile: true,
        canManageOwnBlocks: true,
        canUpdateOwnProfile: false,
        canDiscoverMembers: false,
        canCreateMarriageRequests: false,
        canReadConversations: false,
        canSendMessages: false,
        canAccessGrantedMedia: false,
      });
    case "suspended":
      return Object.freeze({
        status: "suspended",
        canReadOwnAccount: true,
        canReadOwnProfile: true,
        canManageOwnBlocks: true,
        canUpdateOwnProfile: false,
        canDiscoverMembers: false,
        canCreateMarriageRequests: false,
        canReadConversations: false,
        canSendMessages: false,
        canAccessGrantedMedia: false,
      });
    case "closed":
      return Object.freeze({
        status: "closed",
        canReadOwnAccount: false,
        canReadOwnProfile: false,
        canManageOwnBlocks: false,
        canUpdateOwnProfile: false,
        canDiscoverMembers: false,
        canCreateMarriageRequests: false,
        canReadConversations: false,
        canSendMessages: false,
        canAccessGrantedMedia: false,
      });
    default:
      return DENY_ALL;
  }
}
