export function canViewCustomerInfo(
  profileRole: string,
  profileUserId: string,
  viewerUserId: string | null,
  viewerRole: string,
): boolean {
  return (
    profileRole === "CUSTOMER" &&
    (profileUserId === viewerUserId || viewerRole === "VENDOR")
  );
}
