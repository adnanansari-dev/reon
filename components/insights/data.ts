import { InsightTab } from "./types";

export const INSIGHTS_TABS: InsightTab[] = [
  {
    id: "visual",
    label: "Computer Vision",
    badge: "CAM SCAN",
    title: "Gait & Body Condition Assessment",
    description: "A proposed photo timeline would help keepers compare posture and gait across visits.",
    mediaType: "image",

    statLabel: "Development status",
    statValue: "Planned",
  },
  {
    id: "acoustic",
    label: "Acoustic Audio",
    badge: "BARN MIC",
    title: "Respiratory Distress & Cough Detection",
    description: "A proposed barn audio journal would keep recordings and observations together.",
    mediaType: "video",

    statLabel: "Development status",
    statValue: "Planned",
  },
  {
    id: "passport",
    label: "QR Passport",
    badge: "INSTANT EHR",
    title: "Lifetime Medical History at a Glance",
    description: "A planned lookup would link a tag to a shared animal history.",
    mediaType: "image",

    statLabel: "Development status",
    statValue: "Planned",
  },
  {
    id: "pharmacy",
    label: "Pharmacy Sync",
    badge: "LIVE INVENTORY",
    title: "Automated Local Medicine Matching",
    description: "Planned pharmacy lookups would help clinics check availability.",
    mediaType: "image",

    statLabel: "Development status",
    statValue: "Planned",
  },
];
