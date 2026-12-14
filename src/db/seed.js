import "dotenv/config";
import { eq } from "drizzle-orm";
import { getChecklistPreset } from "../lib/checklist-presets.js";
import { hashPassword } from "../lib/crypto.js";
import { ALL_PERMISSIONS, PERMISSIONS } from "../lib/permissions.js";
import { db, schema } from "./drizzle.js";

const DEMO_PASSWORD = "password";

async function seed() {
  const slug = "skyline-travels";
  const [existingOrg] = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.slug, slug))
    .limit(1);

  if (existingOrg) {
    console.log(
      `Seed skipped: "${existingOrg.name}" (${slug}) already exists (id=${existingOrg.id}).`
    );
    return;
  }

  const passwordHash = hashPassword(DEMO_PASSWORD);
  const now = new Date();
  const in365Days = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  const in90Days = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
  const in10Days = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
  const fiveDaysAgo = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

  // 1. Organization
  const [org] = await db
    .insert(schema.organizations)
    .values({
      name: "Skyline Travels & Visa",
      slug,
      sector: "travel",
      currency: "BDT",
      brandColor: "#047857",
      plan: "pro",
    })
    .returning();

  // 2. Roles
  const [ownerRole] = await db
    .insert(schema.roles)
    .values({
      organizationId: org.id,
      name: "Owner",
      permissions: [...ALL_PERMISSIONS],
      isOwner: true,
    })
    .returning();

  const [counsellorRole] = await db
    .insert(schema.roles)
    .values({
      organizationId: org.id,
      name: "Visa Counsellor",
      permissions: [
        PERMISSIONS.CLIENTS_VIEW,
        PERMISSIONS.CLIENTS_MANAGE,
        PERMISSIONS.CASES_VIEW,
        PERMISSIONS.CASES_MANAGE,
      ],
      isOwner: false,
    })
    .returning();

  const [docOfficerRole] = await db
    .insert(schema.roles)
    .values({
      organizationId: org.id,
      name: "Document Officer",
      permissions: [
        PERMISSIONS.CLIENTS_VIEW,
        PERMISSIONS.CASES_VIEW,
        PERMISSIONS.DOCUMENTS_VERIFY,
      ],
      isOwner: false,
    })
    .returning();

  const [accountsRole] = await db
    .insert(schema.roles)
    .values({
      organizationId: org.id,
      name: "Accounts Manager",
      permissions: [
        PERMISSIONS.CASES_VIEW,
        PERMISSIONS.BOOKINGS_MANAGE,
        PERMISSIONS.FINANCE_VIEW,
        PERMISSIONS.FINANCE_MANAGE,
      ],
      isOwner: false,
    })
    .returning();

  // 3. Staff Users + Client User (all with password = "password")
  const staffConfigs = [
    {
      name: "Tariq Mahmud",
      email: "owner@skyline.com",
      phone: "+8801711000001",
      roleId: ownerRole.id,
      userType: "staff",
    },
    {
      name: "Farhana Akter",
      email: "counsellor@skyline.com",
      phone: "+8801711000002",
      roleId: counsellorRole.id,
      userType: "staff",
    },
    {
      name: "Mehedi Hasan",
      email: "documents@skyline.com",
      phone: "+8801711000003",
      roleId: docOfficerRole.id,
      userType: "staff",
    },
    {
      name: "Sadia Islam",
      email: "accounts@skyline.com",
      phone: "+8801711000004",
      roleId: accountsRole.id,
      userType: "staff",
    },
    {
      name: "Arafat Rahman",
      email: "client@skyline.com",
      phone: "+8801712345678",
      roleId: null,
      userType: "client",
    },
  ];

  const createdUsers = [];
  for (const u of staffConfigs) {
    const [user] = await db
      .insert(schema.users)
      .values({
        organizationId: org.id,
        roleId: u.roleId,
        userType: u.userType,
        name: u.name,
        email: u.email,
        phone: u.phone,
        passwordHash,
        status: "active",
        emailVerifiedAt: now,
      })
      .returning();

    await db.insert(schema.userSettings).values({
      userId: user.id,
      theme: "system",
      language: "en",
      emailNotifications: true,
    });

    createdUsers.push(user);
  }

  const counsellorUser = createdUsers[1];
  const accountsUser = createdUsers[3];
  const clientUser = createdUsers[4];

  // 4. Clients
  const [client1] = await db
    .insert(schema.clients)
    .values({
      organizationId: org.id,
      userId: clientUser.id,
      fullName: "Arafat Rahman",
      phone: "01712345678",
      normalizedPhone: "+8801712345678",
      passportNumber: "B09876543",
      passportExpiry: in365Days,
    })
    .returning();

  const [client2] = await db
    .insert(schema.clients)
    .values({
      organizationId: org.id,
      userId: null,
      fullName: "Nusrat Jahan",
      phone: "01819876543",
      normalizedPhone: "+8801819876543",
      passportNumber: "A04561234",
      passportExpiry: in90Days,
    })
    .returning();

  // 5. Visa Cases
  const [case1] = await db
    .insert(schema.cases)
    .values({
      organizationId: org.id,
      clientId: client1.id,
      assignedStaffId: counsellorUser.id,
      caseNumber: "TRV-2026-001",
      caseType: "Student Visa",
      destinationCountry: "Canada",
      stage: "under_review",
      travelDate: new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000),
    })
    .returning();

  const [case2] = await db
    .insert(schema.cases)
    .values({
      organizationId: org.id,
      clientId: client2.id,
      assignedStaffId: counsellorUser.id,
      caseNumber: "TRV-2026-002",
      caseType: "Tourist Visa",
      destinationCountry: "UK",
      stage: "documents_pending",
      travelDate: in10Days,
      updatedAt: fiveDaysAgo,
    })
    .returning();

  // 6. Checklists
  const preset1 = getChecklistPreset("Canada", "Student Visa");
  await db.insert(schema.caseChecklistItems).values(
    preset1.map((item, idx) => ({
      organizationId: org.id,
      caseId: case1.id,
      ...item,
      status: idx < 3 ? "verified" : "pending",
    }))
  );

  const preset2 = getChecklistPreset("UK", "Tourist Visa");
  await db.insert(schema.caseChecklistItems).values(
    preset2.map((item) => ({
      organizationId: org.id,
      caseId: case2.id,
      ...item,
      status: "pending",
    }))
  );

  // 7. Case History
  await db.insert(schema.caseHistory).values([
    {
      organizationId: org.id,
      caseId: case1.id,
      fromStage: null,
      toStage: "draft",
      remark: "Case created with Canada Student Visa checklist.",
      changedByName: counsellorUser.name,
    },
    {
      organizationId: org.id,
      caseId: case1.id,
      fromStage: "draft",
      toStage: "under_review",
      remark: "Core documents received and moved to review.",
      changedByName: counsellorUser.name,
    },
    {
      organizationId: org.id,
      caseId: case2.id,
      fromStage: null,
      toStage: "documents_pending",
      remark: "Awaiting UK Tourist Visa supporting files.",
      changedByName: counsellorUser.name,
    },
  ]);

  // 8. Booking, Invoice & Payment
  await db.insert(schema.bookings).values({
    organizationId: org.id,
    caseId: case1.id,
    bookingType: "flight",
    provider: "Emirates",
    referenceCode: "EK-585-PNR",
    costAmount: "95000.00",
    sellAmount: "108000.00",
    status: "confirmed",
  });

  const [inv1] = await db
    .insert(schema.invoices)
    .values({
      organizationId: org.id,
      caseId: case1.id,
      invoiceNumber: "INV-2026-001",
      totalAmount: "120000.00",
      paidAmount: "70000.00",
      status: "partial",
      dueDate: in10Days,
    })
    .returning();

  await db.insert(schema.invoices).values({
    organizationId: org.id,
    caseId: case2.id,
    invoiceNumber: "INV-2026-002",
    totalAmount: "45000.00",
    paidAmount: "0.00",
    status: "unpaid",
    dueDate: in10Days,
  });

  await db.insert(schema.payments).values({
    organizationId: org.id,
    invoiceId: inv1.id,
    amount: "70000.00",
    method: "bkash",
    reference: "TRX984512",
    recordedByName: accountsUser.name,
    paidAt: now,
  });

  // 9. Notifications & Audit Logs
  await db.insert(schema.notifications).values([
    {
      organizationId: org.id,
      userId: createdUsers[0].id,
      type: "system",
      title: "Workspace Seeded",
      message: "Skyline Travels & Visa demo workspace is ready.",
      link: "/dashboard",
    },
    {
      organizationId: org.id,
      userId: clientUser.id,
      type: "case",
      title: "Case TRV-2026-001 Under Review",
      message: "Your Canada Student Visa case is currently under review.",
      link: "/portal",
    },
  ]);

  await db.insert(schema.auditLogs).values([
    {
      organizationId: org.id,
      actorName: createdUsers[0].name,
      action: "organization.seeded",
      details: "Initialized demo workspace with staff roles and sample cases.",
    },
    {
      organizationId: org.id,
      actorName: accountsUser.name,
      action: "payment.recorded",
      details: "Recorded 70000.00 (bkash) on invoice INV-2026-001",
    },
  ]);

  const result = { org, users: createdUsers };

  console.log(`Seeded organization "${result.org.name}" (slug: ${result.org.slug}):`);
  for (const u of result.users) {
    console.log(`  - ${u.email} (${u.userType}) / password: ${DEMO_PASSWORD}`);
  }
}

seed()
  .then(() => {
    console.log("Database seeding completed.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Database seeding failed:", error);
    process.exit(1);
  });
