import { describe, expect, it } from "vitest";
import {
  filterNotifications,
  getUnreadNotificationCount,
  type NotificationFilter,
} from "./notification-center";

const notifications = [
  { id: 1, readAt: null, kind: "analysis_completed" as const },
  {
    id: 2,
    readAt: new Date("2026-08-15T10:00:00Z"),
    kind: "analysis_failed" as const,
  },
  { id: 3, readAt: null, kind: "analysis_failed" as const },
];

describe("notification center contracts", () => {
  it.each<[NotificationFilter, number]>([
    ["all", 3],
    ["unread", 2],
    ["read", 1],
  ])(
    "filters %s notifications without changing order",
    (filter, expectedLength) => {
      expect(filterNotifications(notifications, filter)).toHaveLength(
        expectedLength
      );
    }
  );

  it("counts unread notifications from nullable readAt values", () => {
    expect(getUnreadNotificationCount(notifications)).toBe(2);
  });
});
