/**
 * Shared ticketing rules: departments, staff roles and internal-note
 * visibility. Internal notes are staff-only: visible to admins (every
 * note), to the assigned expert, and to the staff member who wrote
 * them — never to the ticket owner.
 */
import type { SessionUser } from "@/lib/auth";

export const TICKET_DEPARTMENTS = [
  { value: "support", label: "پشتیبانی" },
  { value: "sales", label: "فروش و تبلیغات" },
  { value: "daily", label: "اجاره روزانه" },
  { value: "finance", label: "مالی و تسویه" },
  { value: "technical", label: "فناوری و سامانه" },
  { value: "agency", label: "امور آژانس‌ها" },
] as const;

export type TicketDepartment = (typeof TICKET_DEPARTMENTS)[number]["value"];

export function departmentLabel(value: string | null | undefined): string {
  return TICKET_DEPARTMENTS.find((d) => d.value === value)?.label ?? value ?? "پشتیبانی";
}

/** Roles that may be assigned as the expert owning a ticket. */
export const STAFF_ROLES = ["admin", "host", "agency"] as const;

export function isStaffRole(role: string): boolean {
  return (STAFF_ROLES as readonly string[]).includes(role);
}

export type TicketLike = { userId: number | null; agencyId: number | null; assignedTo: number | null };

/** May this user manage the ticket (assign, close, internal notes)? */
export function isTicketStaff(user: SessionUser, ticket: TicketLike, agencyOwnerId?: number | null): boolean {
  if (user.role === "admin") return true;
  if (ticket.assignedTo === user.id) return true;
  if (ticket.agencyId && agencyOwnerId === user.id) return true;
  return false;
}

/** May this user see a given message? Internal notes are staff-only. */
export function canSeeMessage(
  user: SessionUser,
  ticket: TicketLike,
  message: { isInternal: boolean; authorId: number | null },
  agencyOwnerId?: number | null,
): boolean {
  if (!message.isInternal) return true;
  if (user.role === "admin") return true;
  if (message.authorId === user.id) return true;
  if (ticket.assignedTo === user.id) return true;
  if (ticket.agencyId && agencyOwnerId === user.id) return true;
  return false;
}
