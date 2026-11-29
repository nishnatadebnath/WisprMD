# Roles and capabilities

Status: demo implementation · last updated 2026-11-28

This document started as a plan and now records the **demo** implementation. The current build has a mock, browser-only sign-in with three default accounts and a capability matrix; the server-side phases below remain the path to real security. Read it with [GLOSSARY.md](../../GLOSSARY.md) and the ADRs in [`docs/adr/`](../adr/).

## Decisions for the demo

The demo deliberately keeps the roles separate and uses synthetic data only.

1. **Separate default accounts** for Admin, Doctor and Staff. The Admin is not also a Doctor, so Admin cannot open clinical notes.
2. **Staff can only register a Patient.** They cannot start a Consultation, dictate, or read a note.
3. **Doctors cannot read each other's notes.** A Case and Consultation carry a `doctorId`; the workspace opens only for that Doctor.
4. **One clinic per deployment.**
5. **Email and password** for the demo, with fixed credentials listed below.
6. **Synthetic data only.** Authentication is a mock: passwords and sessions live in `localStorage`, so this is not security.

| Role | Email | Password | Default name |
| --- | --- | --- | --- |
| Admin | `admin@wisprmd.demo` | `admin123` | Alex Admin |
| Doctor | `doctor@wisprmd.demo` | `doctor123` | Dr. Demo Clinician |
| Staff | `staff@wisprmd.demo` | `staff123` | Sam Staff |

The capability registry is [`src/domain/roles.ts`](../../src/domain/roles.ts), the accounts are in [`src/domain/user.ts`](../../src/domain/user.ts), and the mock session and per-Doctor Memory live in [`src/lib/store.ts`](../../src/lib/store.ts). The Patient Screen keeps its own PIN (default `1234`) and is still a handed-over device screen, not an account.

## The problem

WisprMD originally had one Clinician, stored in the browser, with no sign-in. Anyone using the device could do everything: edit the profile, add patients, dictate, sign, export, reset the demo data. There was no way to let a front-desk Staff member register a Patient without also giving them the clinical record.

We need:

- A clinic **Admin** who can add, remove and re-role Doctors and Staff.
- **Doctors** who can add Patients and own clinical work.
- **Staff** who can add Patients and start intake, but cannot read or write clinical notes.
- One place that answers "may this person do this?" — used by the server, the API and the UI.

## Goals

1. Define roles and a capability catalog with no ambiguity about who may do what.
2. Enforce every action on the server, not only by hiding buttons.
3. Keep the current single-Clinician demo working during the transition.
4. Make the first version small enough to ship: one clinic per deployment, three roles, email/password sign-in.
5. Leave room for multi-clinic, Auditor and SSO without renaming everything later.

## Non-goals for v1

- Multi-clinic organisations, cross-clinic sharing or a platform Super Admin.
- Scheduling/appointments, billing, or messaging.
- Per-field clinical permissions (e.g. "may read vitals but not assessment").
- Letting a Patient sign in. The Patient Screen stays a handed-over device screen; the PIN remains a device lock, not an identity.
- Replacing Wispr Flow or changing the parser/AI rules in the ADRs.

## Roles

A user can hold **more than one role** in the same clinic. This matters in small clinics where the owner is also the doctor. Capabilities are the union of the roles.

| Role | Who they are | Default stance |
| --- | --- | --- |
| **Admin** | Runs the clinic: team, settings, data export, audit. | Full operational access. No clinical authoring unless also a Doctor. |
| **Doctor** | Clinician who sees Patients and signs SOAP Notes. | Full clinical access in the clinic; signs only their own notes. |
| **Staff** | Front desk, clinic assistant or nurse aide. | Registers Patients and starts intake. No clinical note content. |
| _Auditor_ | Future read-only role for audit and signed records. | Not in v1. |
| _Patient_ | Not an account. | Device-only Patient Screen. |

## Capability catalog

Capabilities are named `resource:action`. They are the only thing the code checks; roles are just bundles of capabilities. A new feature adds a capability to this table before it adds a role check.

### Team and clinic

| Capability | What it allows |
| --- | --- |
| `team:view` | See the clinic roster (names and roles). |
| `team:invite` | Invite a Doctor or Staff member. |
| `team:assign_role` | Change another member's roles. |
| `team:deactivate` | Suspend or reactivate a member. |
| `team:view_invitations` | See pending and expired invitations. |
| `clinic:update` | Edit clinic name and operational settings. |
| `settings:manage` | Change app-wide settings (typing-speed defaults, AI model choice). |
| `data:export` | Export clinic data. |
| `data:import` | Import a backup into the clinic. |
| `data:reset_demo` | Reset synthetic demo data. |
| `audit:view` | Read the audit trail. |

### Patients

| Capability | What it allows |
| --- | --- |
| `patient:create` | Register a new Patient. |
| `patient:read` | See Patient demographics and Case/Consultation status. |
| `patient:update` | Edit demographics and contact details. |
| `patient:read_clinical` | Read SOAP Notes, Narrations, Red Flags, Gaps and suggestions. |
| `patient:merge` | Merge duplicate Patients. |
| `patient:delete` | Soft-delete a Patient who has no Signed notes. |

### Consultations

| Capability | What it allows |
| --- | --- |
| `consultation:create` | Start a draft Consultation or intake. |
| `consultation:read_status` | See whether a Consultation is a Draft or Signed, without its content. |
| `consultation:read_note` | Read the SOAP Note and its provenance. |
| `consultation:dictate` | Add a Dictation, including Voice Corrections. |
| `consultation:edit_draft` | Edit fields of an owned Draft. |
| `consultation:review` | Run the Review and accept/dismiss Gaps. |
| `consultation:sign` | Sign off an owned Draft. |
| `consultation:addendum` | Attach an Addendum to a Signed note. |
| `consultation:accept_suggestion` | Accept a Possible Problem or Referral Suggestion. |
| `consultation:delete_draft` | Delete a Draft. |
| `consultation:hand_to_patient` | Open the Patient Screen for a Narration. |
| `consultation:export` | Copy or print an owned note. |

### Memory and analytics

| Capability | What it allows |
| --- | --- |
| `memory:read_own` | See one's own Learned Cues and Locked Terms. |
| `memory:manage_own` | Remove one's own Learned Cues and Locked Terms. |
| `analytics:view_own` | See analytics for one's own Signed Consultations. |
| `analytics:view_clinic` | See clinic-wide analytics. |
| `analytics:export` | Export analytics data. |

## Role → capability matrix

`✓` = allowed · `—` = denied · `own` = allowed only on the user's own resource · `*` = allowed when the user also holds the Doctor role.

| Capability | Admin | Doctor | Staff |
| --- | :---: | :---: | :---: |
| `team:view` | ✓ | ✓ | ✓ |
| `team:invite` | ✓ | — | — |
| `team:assign_role` | ✓ | — | — |
| `team:deactivate` | ✓ | — | — |
| `team:view_invitations` | ✓ | — | — |
| `clinic:update` | ✓ | — | — |
| `settings:manage` | ✓ | — | — |
| `data:export` | ✓ | — | — |
| `data:import` | ✓ | — | — |
| `data:reset_demo` | ✓ | — | — |
| `audit:view` | ✓ | — | — |
| `patient:create` | ✓ | ✓ | ✓ |
| `patient:read` | ✓ | ✓ | ✓ |
| `patient:update` | ✓ | ✓ | ✓ |
| `patient:read_clinical` | —* | ✓ | — |
| `patient:merge` | ✓ | — | — |
| `patient:delete` | ✓ | — | — |
| `consultation:create` | —* | ✓ | ✓ |
| `consultation:read_status` | ✓ | ✓ | ✓ |
| `consultation:read_note` | —* | ✓ | — |
| `consultation:dictate` | —* | ✓ | — |
| `consultation:edit_draft` | —* | own | — |
| `consultation:review` | —* | own | — |
| `consultation:sign` | —* | own | — |
| `consultation:addendum` | —* | ✓ | — |
| `consultation:accept_suggestion` | —* | ✓ | — |
| `consultation:delete_draft` | ✓ | own | — |
| `consultation:hand_to_patient` | —* | ✓ | ✓ |
| `consultation:export` | —* | own | — |
| `memory:read_own` | —* | ✓ | — |
| `memory:manage_own` | —* | ✓ | — |
| `analytics:view_own` | —* | ✓ | — |
| `analytics:view_clinic` | ✓ | ✓ | — |
| `analytics:export` | ✓ | ✓ | — |

Two deliberate choices to confirm before building:

- **Admin does not read clinical notes by default.** An owner who is also the doctor gets that access through the Doctor role. This keeps least privilege honest.
- **Staff may start a Consultation but may not read it.** This lets reception register a walk-in and hand the device over without exposing the note.

## Scoping rules

A capability says *what*; a scope says *which records*.

- **Clinic scope.** Every Patient, Case, Consultation, Membership and audit event carries a `clinicId`. A request may only touch records in the actor's clinic.
- **Own.** For a Consultation, "own" means the actor is the signing Doctor or the Doctor who created the Draft. Another Doctor may read a note in the clinic but may not edit or sign it.
- **Staff redaction.** Staff responses return demographics and status only. Clinical fields are omitted server-side, not hidden in the browser. A direct request for a note returns `403` with no note body.
- **Addendum.** Any Doctor in the clinic may add an Addendum to a Signed note; the Addendum records its author and the Signed note never changes.
- **Drafts.** Only the owning Doctor may edit or sign a Draft. An Admin may delete an abandoned Draft for operational cleanup; that action is audited.
- **Last Admin.** The last active Admin cannot be deactivated or demoted. A user cannot change their own roles.
- **Role changes are immediate.** Permissions are read from the membership on every request, and a deactivation revokes active sessions.

## Enforcement architecture

The server is the source of truth. UI checks are only for a good experience.

```
src/domain/roles.ts          Role, Capability, ROLE_CAPABILITIES, can()
src/server/auth.ts           currentUser(), requireUser(), requireCapability()
src/server/audit.ts          append-only audit events
src/app/api/**/route.ts      every handler calls requireCapability() first
src/components/Can.tsx       <Can do="team:invite"> for buttons and links
```

- `can(actor, capability, resource?)` is a pure function and is exhaustively tested against the matrix.
- `requireCapability()` throws `401` when there is no session and `403` when the capability is missing. It never trusts a role, `clinicId` or user ID sent in a request body.
- **Deny by default.** A route without an explicit capability check fails review and should fail a test.
- **Redact at the boundary.** Staff and Admin DTOs omit clinical fields; the client never receives data it may not show.
- Every denied mutation and every team/role change writes an audit event.

## Data model

```ts
type Role = "admin" | "doctor" | "staff";

type User = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;      // argon2id
  status: "active" | "suspended";
  createdAt: string;
  lastLoginAt?: string;
};

type Clinic = {
  id: string;
  name: string;
  createdAt: string;
};

type Membership = {
  id: string;
  clinicId: string;
  userId: string;
  roles: Role[];
  status: "invited" | "active" | "suspended";
  invitedBy?: string;
  invitedAt?: string;
  acceptedAt?: string;
};

type Invitation = {
  id: string;
  clinicId: string;
  email: string;
  roles: Role[];
  tokenHash: string;         // single use, expires in 7 days
  expiresAt: string;
  invitedBy: string;
};

type AuditEvent = {
  id: string;
  clinicId: string;
  actorUserId: string;
  action: string;            // e.g. "team.role_changed"
  resourceType: string;
  resourceId: string;
  outcome: "allowed" | "denied";
  at: string;
  meta?: Record<string, string>;
};
```

Existing records gain `clinicId`, `createdBy`, `assignedDoctorId` and, for Signed notes, `signedBy`. The current `Clinician` profile becomes a `User` + `Membership`; the PIN stays on the device/Patient Screen.

## Auth and account flows

- **Sign-in:** email + password, database-backed sessions in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. No role or clinic data in the cookie.
- **Bootstrap:** a one-time `/setup` screen creates the Clinic and its first Admin, available only when the database has no users. Optionally seed the first Admin from an environment variable for deployments.
- **Invite:** Admin enters an email and roles. The invitee gets a single-use link (email in production; a copyable link in the demo), sets a name and password, and becomes active.
- **Role change:** Admin only, audited, cannot change own roles, cannot remove the last Admin.
- **Deactivate:** immediate session revocation; the user's Signed notes stay attributed and readable.
- **Password reset:** Admin-initiated link; never display an existing password.
- **PIN:** still unlocks the Patient Screen. It is not a login and is not used for API authorization.

## API surface (v1)

All routes are clinic-scoped and capability-checked. The exact transport can change, but the checks cannot.

| Route | Capability |
| --- | --- |
| `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me` | authenticated user |
| `GET /api/team` | `team:view` |
| `POST /api/team/invite` | `team:invite` |
| `PATCH /api/team/:userId` | `team:assign_role` |
| `POST /api/team/:userId/deactivate` | `team:deactivate` |
| `POST /api/patients` | `patient:create` |
| `GET /api/patients`, `GET /api/patients/:id` | `patient:read` (clinical fields redacted) |
| `PATCH /api/patients/:id` | `patient:update` |
| `POST /api/consultations` | `consultation:create` |
| `GET /api/consultations/:id` | `consultation:read_note` or status-only for Staff |
| `PATCH /api/consultations/:id` | `consultation:edit_draft` + own |
| `POST /api/consultations/:id/sign` | `consultation:sign` + own |
| `POST /api/consultations/:id/addendum` | `consultation:addendum` |
| `POST /api/dictate`, `/api/review`, `/api/narrate` | the corresponding clinical capability + authenticated session |
| `GET /api/audit` | `audit:view` |
| `GET /api/export` | `data:export` |

The current `/api/dictate`, `/api/review` and `/api/narrate` routes are unauthenticated and accept a whole note from the client. They must be closed before roles mean anything.

## UI changes

- **Header:** user name and role badge; Team link only with `team:view` + `team:invite`; Analytics and Memory according to capability.
- **Team page (`/team`):** roster, pending invitations, invite dialog, role editor, deactivate/reactivate. Admin only.
- **Patients page:** Staff and Doctors both see **Add patient**. Staff also sees **Start intake**; no note links.
- **Consultation page:** Staff gets a status-only view or `403`; Doctors get the workspace.
- **Patient page:** Staff sees demographics, Cases and status; no clinical content.
- **403 page:** explains who to ask, without leaking record details.
- **Patient Screen:** unchanged visually; the signed-in Staff/Doctor session stays on the device, and the PIN keeps the Patient out of the app.
- **Empty states:** "No Doctors yet — invite one" for Admin; "Ask an Admin to invite you" for a suspended user.

## Migration from the single-Clinician app

Roles cannot be real while all data lives in `localStorage`: a user can edit the role field or call the AI routes directly. The safe path is:

1. Add the capability layer and tests with no behavior change.
2. Add auth, Postgres and server-side persistence behind a feature flag.
3. On first sign-in, offer **Import this browser's data**: read the existing `wisprmd:v1` state, POST it to the server, assign the current Clinic and user, and keep localStorage as a read-only cache until the import is confirmed.
4. Once the server owns the data, turn on the Team page and role-aware UI.
5. Keep a development-only local mode for `npm run dev` without a database, clearly labelled "no auth".

A "role switcher" in local state is acceptable only for a demo and must be labelled as not being security. It should not ship to a real clinic.

## Phased delivery

Estimates assume one developer and include tests and docs.

| Phase | Work | Estimate |
| --- | --- | --- |
| **0. Contract** | Confirm this matrix and the open questions; add `docs/adr/0005-roles-and-capabilities.md`; add `roles.ts` with capabilities, matrix and exhaustive tests. No behavior change. | 1 day |
| **1. Identity** | Postgres in Docker Compose; `User`, `Clinic`, `Membership`, `Session`, `Invitation`; password hashing; login/logout; `/setup` bootstrap; `/api/me`. | 3–5 days |
| **2. Enforcement** | Server persistence for Patients/Cases/Consultations; `requireCapability()` on every route; redacted DTOs; audit events; 401/403; CSRF and rate limits. | 5–7 days |
| **3. Team UI** | `/team` roster, invite, accept-invite, role editor, deactivate; last-Admin guard; session revocation. | 2–3 days |
| **4. Role-aware UX** | Header, nav, Patients, Consultation, Memory and Analytics gating; Staff intake flow; 403 page; empty states. | 2–3 days |
| **5. Hardening** | Permission-matrix integration tests, IDOR tests, E2E flows, audit review, docs and README update. | 2–3 days |

Total: roughly **3 weeks**. Phase 2 is the long pole because roles without server-owned data are theatre.

## Testing the matrix

- **Unit:** every capability × role cell, including multi-role union and `own` scope.
- **Integration:** each API route returns `401` without a session and `403` for a role that lacks the capability; Staff note responses contain no clinical fields; a Doctor cannot sign another Doctor's Draft; a Staff user cannot read a note by guessing its ID.
- **E2E:** Admin invites a Doctor and a Staff member; Staff registers a Patient and starts intake; Doctor dictates, reviews and signs; Admin cannot open the note; Admin changes a role and the change applies on the next request; the last Admin cannot be removed.
- **Security:** no role, `clinicId` or `userId` accepted from the client; session revocation on deactivation; CSRF on cookie-authenticated mutations; rate-limited login.

## Acceptance criteria

- One capability registry and one matrix drive server, API and UI checks.
- Every mutating API route has an explicit capability check; a route without one fails the test suite.
- Staff can add a Patient but receives `403` and no note body for a clinical record.
- Admin can invite/deactivate/re-role Doctors and Staff; no other role can.
- Admin cannot sign a note unless also a Doctor.
- The last Admin cannot be demoted or deactivated; no one can change their own roles.
- Role changes and deactivations take effect on the next request.
- Team and role changes appear in the audit trail.
- The existing demo data can be imported and the app still builds and runs with Docker Compose.

## Resolved for the demo

1. **Admin and Doctor are separate accounts.** Admin alone does not read notes.
2. **Staff register Patients only**; they do not start a Consultation or intake.
3. **Doctors see only their own notes.**
4. **One clinic per deployment.**
5. **Email/password**, mocked in the browser.
6. **Synthetic data only.**

## Open questions for real auth

These matter once the demo moves to server-owned data.

1. Should a role change require a reason stored in the audit trail? [Yes, optional note.]
2. Should Admin be able to read clinical notes for complaints/audit? [No by default; grant the Doctor role or add an Auditor later.]
3. Do you need appointments/scheduling as part of Staff's job? [Not in v1.]
4. Do you want a platform-level Super Admin, separate from a clinic Admin? [No, not in v1.]
5. Should the Patient Screen ever be a real Patient account? [No; keep it a device screen with a PIN.]
