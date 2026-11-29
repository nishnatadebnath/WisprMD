import type { Role } from "./roles";

/**
 * Demo users. Authentication is a mock: passwords are stored in localStorage and never leave the browser.
 * The three default accounts exist so the demo can switch between Admin, Doctor and Staff.
 */
export type UserStatus = "active" | "inactive";

export type User = {
  id: string;
  name: string;
  email: string;
  /** Demo only. Never do this in a real deployment. */
  password: string;
  role: Role;
  /** Job title shown next to the name, e.g. "General Physician". */
  title: string;
  /** 4-digit PIN for leaving the Patient Screen. Doctors use it; others may leave it empty. */
  pin?: string;
  status: UserStatus;
};

export const DEFAULT_USERS: readonly User[] = [
  {
    id: "u-admin",
    name: "Alex Admin",
    email: "admin@wisprmd.demo",
    password: "admin123",
    role: "admin",
    title: "Clinic administrator",
    status: "active",
  },
  {
    id: "u-doctor",
    name: "Dr. Demo Clinician",
    email: "doctor@wisprmd.demo",
    password: "doctor123",
    role: "doctor",
    title: "General Physician",
    pin: "1234",
    status: "active",
  },
  {
    id: "u-staff",
    name: "Sam Staff",
    email: "staff@wisprmd.demo",
    password: "staff123",
    role: "staff",
    title: "Front desk",
    status: "active",
  },
];

export function defaultUser(role: Role): User {
  const user = DEFAULT_USERS.find((u) => u.role === role);
  if (!user) throw new Error(`No default user for role ${role}`);
  return { ...user };
}

/** The snapshot written into a Signed SOAP Note. */
export function signerOf(user: User): { name: string; role: string } {
  return { name: user.name, role: user.title || user.role };
}

/** Shown on the login page so the demo accounts are easy to find. */
export const DEMO_ACCOUNTS = DEFAULT_USERS.map((u) => ({
  role: u.role,
  name: u.name,
  email: u.email,
  password: u.password,
  title: u.title,
}));
