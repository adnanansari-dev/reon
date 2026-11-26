export interface VetBenefit {
  id: string;
  tag: string;
  tagColor: string;
  title: string;
  shortDesc: string;
  statValue: string;
  statLabel: string;
  popupDetails: {
    overview: string;
    highlights: string[];
  };
}

export const vetBenefits: VetBenefit[] = [
  {
    id: "qr-scan-diagnostics",
    tag: "INSTANT ANIMAL QR SCAN",
    tagColor: "bg-blue-50 text-blue-700 border-blue-200",
    title: "1-Tap QR Health History",
    shortDesc: "A planned QR lookup would open the animal record shared with a practitioner.",
    statValue: "Planned",
    statLabel: "Development status",
    popupDetails: {
      overview: "Use a shared animal identifier to find relevant visit notes.",
      highlights: [
        "Instant breakdown of AI-identified illness risk factors",
        "Chronological medical records and vaccination logs",
        "Seamless patient sharing across mobile and desktop devices"
      ]
    }
  },
  {
    id: "verified-sos-emergency",
    tag: "VERIFIED VET NETWORK",
    tagColor: "bg-red-50 text-red-700 border-red-200",
    title: "Credentialed Onboarding & SOS",
    shortDesc: "Vet credential checks and local contact requests are planned.",
    statValue: "Planned",
    statLabel: "Development status",
    popupDetails: {
      overview: "The proposed workflow includes checking credentials before enabling clinical access.",
      highlights: [
        "Government/board license verification process",
        "Real-time emergency SOS push notifications with farm GPS coordinates",
        "Custom availability toggles for on-call emergency shifts"
      ]
    }
  },
  {
    id: "appointments-reports",
    tag: "CLINICAL WORKFLOW",
    tagColor: "bg-purple-50 text-purple-700 border-purple-200",
    title: "Smart Bookings & Pre-Intake",
    shortDesc: "Planned visit requests would include observations from the keeper.",
    statValue: "Planned",
    statLabel: "Development status",
    popupDetails: {
      overview: "Review a keeper’s notes and attachments when preparing for a visit.",
      highlights: [
        "Automated calendar syncing for field and tele-health visits",
        "Pre-analyzed video clips highlighting movement or skin issues",
        "One-click SOAP note charting and digital export"
      ]
    }
  },
  {
    id: "pharmacy-inventory-delivery",
    tag: "STOCK & PHARMACY LINK",
    tagColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
    title: "Medicine Stock & Pharmacy Network",
    shortDesc: "Planned stock tools would help clinics check medicine availability.",
    statValue: "Planned",
    statLabel: "Development status",
    popupDetails: {
      overview: "The proposed workflow would let clinics check supplies and track requests.",
      highlights: [
        "Real-time clinic medicine inventory and low-stock alerts",
        "1-tap digital e-prescription dispatch to local pharmacies",
        "Live delivery status tracking for urgent medical supplies"
      ]
    }
  }
];
