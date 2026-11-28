/**
 * Roles and capabilities. This is the single source of truth for what a role may do.
 *
 * The current build is a demo: the checks run in the browser and data lives in localStorage.
 * The same capability names are intended to move to server-side checks when real auth arrives.
 */

export type Role = "admin" | "doctor" | "staff";

export type Capability =
  | "team:view"
  | "team:manage"
  | "patient:create"
  | "patient:read"
  | "patient:update"
  | "consultation:create"
  | "consultation:read_note"
  | "consultation:dictate"
  | "consultation:edit_draft"
  | "consultation:review"
  | "consultation:sign"
  | "consultation:hand_to_patient"
  | "consultation:delete_draft"
  | "consultation:export"
  | "memory:read_own"
  | "memory:manage_own"
  | "analytics:view_own"
  | "analytics:view_clinic"
  | "data:reset_demo";

const ADMIN: Capability[] = [
  "team:view",
  "team:manage",
  "patient:create",
  "patient:read",
  "analytics:view_clinic",
  "data:reset_demo",
];

const DOCTOR: Capability[] = [
  "patient:create",
  "patient:read",
  "patient:update",
  "consultation:create",
  "consultation:read_note",
  "consultation:dictate",
  "consultation:edit_draft",
  "consultation:review",
  "consultation:sign",
  "consultation:hand_to_patient",
  "consultation:delete_draft",
  "consultation:export",
  "memory:read_own",
  "memory:manage_own",
  "analytics:view_own",
];

/** Staff register Patients and read demographics. Nothing clinical. */
const STAFF: Capability[] = ["patient:create", "patient:read"];

export const ROLE_CAPABILITIES: Record<Role, readonly Capability[]> = {
  admin: ADMIN,
  doctor: DOCTOR,
  staff: STAFF,
};

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  doctor: "Doctor",
  staff: "Staff",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: "Manages the team and clinic analytics. Cannot open clinical notes.",
  doctor: "Sees their own Patients and notes, and signs their own SOAP Notes.",
  staff: "Registers Patients. Cannot open clinical notes.",
};

/** Roles an Admin may assign from the Team page. Admin itself stays a single default account in this demo. */
export const ASSIGNABLE_ROLES: Role[] = ["doctor", "staff"];

export function can(role: Role, capability: Capability): boolean {
  return ROLE_CAPABILITIES[role].includes(capability);
}

export function canViewAnalytics(role: Role): boolean {
  return can(role, "analytics:view_own") || can(role, "analytics:view_clinic");
}

/**
 * Doctors may open only the notes they wrote. Admin and Staff may never open a note.
 * This is the rule behind "Doctors cannot read each other's notes".
 */
export function canOpenConsultation(role: Role, userId: string, doctorId: string): boolean {
  return role === "doctor" && userId === doctorId;
}
