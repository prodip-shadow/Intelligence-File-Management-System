export const DESTINATION_COUNTRIES = [
  "Canada",
  "UK",
  "Schengen",
  "UAE",
  "Malaysia",
  "Saudi Arabia",
  "USA",
  "Australia",
  "Other",
];

export const CASE_TYPES = [
  "Tourist Visa",
  "Student Visa",
  "Work Permit",
  "Hajj & Umrah",
  "Tour Package",
];

export const CASE_STAGES = [
  "draft",
  "documents_pending",
  "under_review",
  "submitted",
  "approved",
  "rejected",
];

export const CASE_STAGE_LABELS = {
  draft: "Draft",
  documents_pending: "Documents Pending",
  under_review: "Under Review",
  submitted: "Submitted",
  approved: "Approved",
  rejected: "Rejected",
};

/**
 * Deterministic country & service checklist preset generator.
 */
export function getChecklistPreset(destinationCountry, caseType) {
  const country = String(destinationCountry || "").toLowerCase();
  const type = String(caseType || "").toLowerCase();

  const items = [
    {
      title: "Valid Passport (Bio & Renewal Pages)",
      documentType: "passport",
      isMandatory: true,
    },
    {
      title: "Passport-Size Photograph",
      documentType: "photo",
      isMandatory: true,
    },
    {
      title: "National ID (NID) / Birth Certificate",
      documentType: "nid",
      isMandatory: true,
    },
    {
      title: "Bank Statement & Solvency Certificate (6 Months)",
      documentType: "bank_statement",
      isMandatory: true,
    },
  ];

  if (type.includes("student")) {
    items.push(
      {
        title: "University Offer Letter / LOA",
        documentType: "offer_letter",
        isMandatory: true,
      },
      {
        title: "Academic Transcripts & Certificates",
        documentType: "academic_docs",
        isMandatory: true,
      },
      {
        title: "English Proficiency (IELTS / PTE / TOEFL)",
        documentType: "language_test",
        isMandatory: false,
      }
    );
  } else if (type.includes("work")) {
    items.push(
      {
        title: "Employment Contract / Job Offer Letter",
        documentType: "job_offer",
        isMandatory: true,
      },
      {
        title: "Experience & Clearance Certificates",
        documentType: "experience_cert",
        isMandatory: true,
      }
    );
  } else if (type.includes("hajj") || type.includes("umrah")) {
    items.push(
      {
        title: "Vaccination Certificate",
        documentType: "vaccination",
        isMandatory: true,
      },
      {
        title: "Mahram / Family Relationship Proof",
        documentType: "relationship_proof",
        isMandatory: false,
      }
    );
  } else if (type.includes("tour")) {
    items.push({
      title: "Confirmed Tour Itinerary & Vouchers",
      documentType: "itinerary",
      isMandatory: false,
    });
  } else {
    items.push(
      {
        title: "NOC / Trade License / Student ID",
        documentType: "noc",
        isMandatory: true,
      },
      {
        title: "Flight & Hotel Itinerary",
        documentType: "itinerary",
        isMandatory: false,
      }
    );
  }

  if (country.includes("schengen") || country.includes("uk")) {
    items.push({
      title: "Travel Medical Insurance",
      documentType: "insurance",
      isMandatory: true,
    });
  }

  if (country.includes("canada") || country.includes("australia")) {
    items.push({
      title: "Statement of Purpose / Cover Letter",
      documentType: "cover_letter",
      isMandatory: true,
    });
  }

  if (country.includes("saudi") || country.includes("uae")) {
    items.push({
      title: "Police Clearance / Medical Fitness",
      documentType: "clearance",
      isMandatory: false,
    });
  }

  const seen = new Set();
  return items.filter((item) => {
    if (seen.has(item.documentType)) return false;
    seen.add(item.documentType);
    return true;
  });
}
