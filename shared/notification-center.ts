export type NotificationFilter = "all" | "unread" | "read";

export type NotificationReadState = {
  readAt: Date | string | null;
};

export function filterNotifications<T extends NotificationReadState>(
  items: T[],
  filter: NotificationFilter
): T[] {
  if (filter === "unread") return items.filter(item => !item.readAt);
  if (filter === "read") return items.filter(item => Boolean(item.readAt));
  return items;
}

export function getUnreadNotificationCount(
  items: NotificationReadState[]
): number {
  return items.reduce((count, item) => count + (item.readAt ? 0 : 1), 0);
}
