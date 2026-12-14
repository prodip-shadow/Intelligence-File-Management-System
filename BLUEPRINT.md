# PROJECT IDEA & FUNCTIONAL BLUEPRINT

## IFMS — Intelligent File & Case Management System
**A Modular, Multi-Tenant B2B SaaS Platform for Travel & Visa Agencies, Education Consultancies, and Law Firms**

---

## 01. Project Overview & Vision

**IFMS (Intelligent File & Case Management System)** is a multi-tenant B2B SaaS web application designed to digitize and automate client case management, secure document handling, and financial tracking for service-based professional agencies. Instead of relying on scattered spreadsheets, paper folders, and messaging apps, agencies operate inside a single, structured, and intelligence-assisted workspace.

### Dual-Purpose Design Philosophy
The architecture is kept clean and zero-Docker (a single Next.js full-stack JavaScript codebase with Neon PostgreSQL and Drizzle ORM) so it remains straightforward to build and defend as a university project, while incorporating true multi-agency isolation (`organizationId` scoping), custom RBAC, and SaaS billing foundations so it can later be commercialized and sold to agencies.

---

## 02. Multi-Sector Architecture (3 Professional Sectors)

During workspace registration, each company selects its professional sector. The platform is architected to support three distinct domains under one shared core, launching with **Travel & Visa** as the complete MVP:

| Sector | Current Scope | Core Capabilities |
| :--- | :--- | :--- |
| **1. Travel & Visa Agency** | **Complete MVP (Active)** | Full operational suite: Client Self-Service Portal, Visa Case Pipeline, Country Document Checklists, Magic-Byte Document Vault, Flight/Hotel Bookings, Invoicing & Payment Ledger, and 5 Decision Intelligence Features. |
| **2. Education Consultancy** | **Phase 2 (Registration Ready)** | Organization registration, Admin/Staff user registration, and a clean modular workspace preview (future release: student admission tracking and university offer checklists). |
| **3. Law Firm / Legal Practice** | **Phase 2 (Registration Ready)** | Organization registration, Admin/Staff user registration, and a clean modular workspace preview (future release: legal matter tracking and court hearing schedules). |

---

## 03. Technology Stack (Zero-Docker & Modular)

| Layer | Technology | Architectural Purpose |
| :--- | :--- | :--- |
| **Frontend & Backend** | Next.js 16 (App Router), React 19, JavaScript (ES6+/JSX) | Unified full-stack codebase using Server Components, Server Actions, and a 4-layer modular architecture (`Validation -> Repository -> Service -> Action`). |
| **UI & Styling** | Tailwind CSS v4, shadcn/ui, Lucide Icons | Minimalist, responsive SaaS dashboard and mobile-friendly client portal. |
| **Database & ORM** | Neon PostgreSQL + Drizzle ORM | Relational schema with strict `organizationId` scoping and zero Docker overhead. |
| **Authentication** | Signed HttpOnly Cookie Session + TOTP 2FA | Secure password hashing and strict route isolation between Staff Workspace and Client Portal. |
| **File Storage** | Storage Adapter Pattern (Local `public/uploads/` -> Cloudinary/S3) | Stores validated files under isolated tenant/case paths; easily swappable to cloud storage. |
| **PDF Generation** | jsPDF | One-click printable PDF invoice and payment receipt generation. |

---

## 04. Multi-Agency Isolation & Dynamic Custom RBAC

- **Multi-Agency Tenant Isolation:** Multiple independent agencies (e.g., Skyline Travels, Global Visa Hub) use the same platform simultaneously. Every business table carries an `organizationId` foreign key, ensuring complete data separation between agencies.
- **Agency-Defined Custom Roles:** Rather than forcing fixed roles, each agency owner can create custom roles (e.g., Visa Counsellor, Document Officer, Ticketing Officer, Accounts Manager) and assign responsibilities using granular permission checkboxes.
- **Granular Permission Set:** Includes `clients:view`, `clients:manage`, `cases:view`, `cases:manage`, `documents:verify`, `bookings:manage`, `finance:view`, `finance:manage`, `team:manage`, and `settings:manage`—enforced on both server endpoints and UI controls.
- **Case-Level Staff Assignment:** Agency owners or managers can assign specific visa cases to individual staff members (`assignedStaffId`) for clear workload visibility and accountability.

---

## 05. Core Functional Modules (Travel & Visa Agency MVP)

### A. Client Self-Service Portal (`/portal` & Branded `/p/[agency-slug]`)
- **Self-Registration from Home:** Clients register directly under their chosen agency with personal and passport details (`userType: 'client'`) and remain strictly isolated from staff workspaces and other clients' records.
- **Service Request & Auto-Checklist:** Clients select a destination country (e.g., Canada, UK, Schengen, UAE, Malaysia, Saudi Arabia) and service type (Tourist Visa, Student Visa, Work Permit, Hajj & Umrah, Tour Package). The system generates a unique case number (e.g., `TRV-2026-001`) and populates country-specific required document checklists.
- **Interactive Document Upload & Re-Upload:** Clients upload required files (Passport, Bank Statement, Photo, NID, NOC) directly against each checklist item, monitor live verification badges (`Pending`, `Uploaded`, `Verified`, `Rejected`), read staff rejection notes, and re-upload corrected files.
- **Live Progress, Bookings & Billing:** Clients track real-time visa stage progression, view confirmed flight/hotel PNR details, check invoice totals (Total, Paid, Due), and download PDF receipts.

### B. Agency Staff Workspace (`/dashboard`)
- **Executive Dashboard & KPIs:** Displays active client count, ongoing visa cases, pending document reviews, total revenue vs. outstanding dues, and prioritized operational alerts.
- **Client Directory & Passport Monitoring:** Searchable client list with automatic 180-day passport validity warnings and duplicate identity alerts.
- **Visa Case Pipeline (State Machine):** Controlled stage transitions (`Draft` -> `Documents Pending` -> `Under Review` -> `Submitted` -> `Approved` / `Rejected`) backed by an immutable `caseHistory` timeline recording who changed what and why.
- **Document Verification:** Officers review client-uploaded files and mark each checklist item `Verified` or `Rejected` with actionable feedback.
- **Bookings & Financial Ledger:** Tracks flight, hotel, insurance, and tour bookings (comparing Cost vs. Sell prices for automatic net profit margin), issues sequential invoices (`INV-2026-001`), and records partial or full payments (Cash, bKash, Nagad, Bank, Card).
- **Tamper-Proof Audit Trail:** Chronological `auditLogs` capturing critical state transitions, document verifications, role updates, and financial entries.

---

## 06. Five Decision Intelligence Features

To justify the **'Intelligent'** core of IFMS without relying on unreliable black-box visa approval predictions, the platform includes a deterministic Rule-Based Decision Intelligence Engine (`src/lib/intelligence.service.js`):

| Intelligence Feature | How It Works & Business Value |
| :--- | :--- |
| **1. Visa Readiness & Rejection Risk Score (0–100%)** | Evaluates IATA 180-day passport validity against travel dates, mandatory checklist verification completion, confirmed booking presence, and payment status to display a live readiness percentage and specific risk factors. |
| **2. Binary Magic-Byte File Inspector** | Inspects leading binary file signatures (`%PDF-`, JPEG `FF D8 FF`, PNG `89 50 4E 47`) during upload to block renamed or spoofed files (such as `.exe` or `.txt` disguised as `.pdf`). |
| **3. Smart Operational Insights Panel** | Continuously scans active records to surface prioritized dashboard alerts: passports expiring within 180 days, cases stalled in the same stage for over 3 days, and upcoming travel dates with unpaid invoice balances. |
| **4. Smart Identity & Duplicate Matcher** | Normalizes phone formats (`+880` / `01X` / `E.164`) and cross-checks passport numbers during registration or intake to warn staff before duplicate client profiles are created. |
| **5. Financial Margin & Overpayment Guard** | Flags negative profit margins (`sellAmount < costAmount`) on bookings with a live Loss Alert and blocks invoice payments that exceed the remaining due balance. |

---

## 07. Four Modern B2B SaaS Features

- **Agency White-Labeling & Branded Portal Link (`/p/[slug]`):** Agency owners configure their custom logo URL, brand accent color, and shareable portal slug so clients experience the agency's own branding during onboarding and tracking.
- **Subscription Plans & Usage Quota Meter (`/dashboard/billing`):** Displays the agency's active tier (`Starter`, `Pro`, `Enterprise`) with visual usage progress bars for Staff Seats, Active Cases, and Uploaded Files, plus a manual plan upgrade request flow.
- **In-App Notification Center (Bell Icon):** Provides real-time unread notifications in both Staff and Client top bars—automatically triggered when clients upload documents or when staff verify/reject files and update visa stages.
- **One-Click PDF Invoice & Payment Receipt Export:** Generates clean, branded, print-ready PDF invoices and payment receipts directly from the finance ledger, case workspace, and client portal.

---

## 08. Core Data Model (12 Multi-Tenant Tables)

| # | Table Name | Primary Fields & Responsibility |
| :--- | :--- | :--- |
| **1** | `organizations` | `id`, `name`, `slug`, `sector` (`travel`/`education`/`legal`), `currency`, `logoUrl`, `brandColor`, `plan` |
| **2** | `roles` | `id`, `organizationId`, `name`, `permissions` (JSON array), `isOwner` |
| **3** | `users` | `id`, `organizationId`, `roleId`, `userType` (`staff`/`client`), `name`, `email`, `phone`, `passwordHash` |
| **4** | `clients` | `id`, `organizationId`, `userId`, `fullName`, `phone`, `normalizedPhone`, `passportNumber`, `passportExpiry` |
| **5** | `cases` | `id`, `organizationId`, `clientId`, `assignedStaffId`, `caseNumber`, `caseType`, `destinationCountry`, `stage`, `travelDate` |
| **6** | `caseChecklistItems` | `id`, `organizationId`, `caseId`, `title`, `documentType`, `isMandatory`, `status`, `fileUrl`, `detectedMime`, `rejectionNote` |
| **7** | `caseHistory` | `id`, `organizationId`, `caseId`, `fromStage`, `toStage`, `remark`, `changedByName`, `createdAt` |
| **8** | `bookings` | `id`, `organizationId`, `caseId`, `bookingType`, `provider`, `referenceCode`, `costAmount`, `sellAmount`, `status` |
| **9** | `invoices` | `id`, `organizationId`, `caseId`, `invoiceNumber`, `totalAmount`, `paidAmount`, `status`, `dueDate` |
| **10** | `payments` | `id`, `organizationId`, `invoiceId`, `amount`, `method`, `reference`, `recordedByName`, `paidAt` |
| **11** | `notifications` | `id`, `organizationId`, `userId`, `title`, `message`, `link`, `isRead`, `createdAt` |
| **12** | `auditLogs` | `id`, `organizationId`, `actorName`, `action`, `details`, `createdAt` |


---

## 09. Frontend Page & Component Convention (`page.jsx` + `client.jsx`)

- For every route/page in `src/app/`, split the route into:
  1. **`page.jsx` (Server Component):** Handles authentication/permission guards (`requireStaff()`, `requireClient()`, `requirePermission()`), initial server-side data fetching via Service functions, and route metadata.
  2. **`client.jsx` (Client Component with `"use client"`):** Receives serialized initial data as props and manages interactive UI state, forms, modals, filters, and Server Action transitions.
