export interface FeatureSection {
  id: string;
  tag: string;
  title: string;
  description: string;
  tagColor: string;
  image?: string;
  popupDetails: {
    overview: string;
    highlights: string[];
    statLabel: string;
    statValue: string;
  };
}

export const featureSections: FeatureSection[] = [
  {
    id: "ai-health",
    tag: "AI DIAGNOSTICS",
    title: "AI Health Analysis",
    description: "A planned photo journal would help keepers record visible changes and discuss them with a veterinarian.",
    tagColor: "text-blue-600 bg-blue-50 border-blue-200",

    popupDetails: {
      overview: "Keep dated observations alongside animal photos for a veterinary review.",
      highlights: [
        "Continuous automated health scoring",
        "Early fever & respiratory illness detection",
        "Integration with wearable livestock sensors"
      ],
      statLabel: "Development status",
      statValue: "Planned"
    }
  },
  {
    id: "smart-dashboard",
    tag: "CENTRAL MANAGEMENT",
    title: "Smart Farm Dashboard",
    description: "A planned dashboard would bring animal profiles and farm records into one place.",
    tagColor: "text-indigo-600 bg-indigo-50 border-indigo-200",

    popupDetails: {
      overview: "Bring animal histories, herd counts and follow-up tasks into one workspace.",
      highlights: [
        "Real-time herd counts & group filtering",
        "Customizable alert threshold settings",
        "Exportable compliance & veterinary logs"
      ],
      statLabel: "Development status",
      statValue: "Planned"
    }
  },
  {
    id: "live-monitoring",
    tag: "REAL-TIME TELEMETRY",
    title: "Live Health Monitoring",
    description: "Planned alerts would help keepers follow up on changes they record.",
    tagColor: "text-emerald-600 bg-emerald-50 border-emerald-200",

    popupDetails: {
      overview: "Choose which changes need attention and who should receive a reminder.",
      highlights: [
        "Instant SMS & Push Notifications",
        "24/7 continuous vital sign tracking",
        "Multi-user staff dispatch queue"
      ],
      statLabel: "Development status",
      statValue: "Planned"
    }
  },
  {
    id: "vaccination-treatment",
    tag: "SCHEDULE MANAGEMENT",
    title: "Vaccination & Treatment",
    description: "A planned calendar would organise vaccination dates and vet-directed follow-ups.",
    tagColor: "text-amber-600 bg-amber-50 border-amber-200",

    popupDetails: {
      overview: "Keep a record of treatments prescribed by a veterinarian and schedule the next review.",
      highlights: [
        "Vet-directed treatment notes",
        "Withdrawal period safety countdowns",
        "Direct vet record sync and sign-offs"
      ],
      statLabel: "Development status",
      statValue: "Planned"
    }
  },
  {
    id: "farm-analytics",
    tag: "PRODUCTIVITY INSIGHTS",
    title: "Farm Performance Analytics",
    description: "Planned charts would help keepers compare growth and production over time.",
    tagColor: "text-purple-600 bg-purple-50 border-purple-200",

    popupDetails: {
      overview: "Compare records from different dates to understand changes on the farm.",
      highlights: [
        "Weight gain trajectory projection",
        "Regional health and yield benchmarking",
        "Feed efficiency optimization charts"
      ],
      statLabel: "Development status",
      statValue: "Planned"
    }
  },
  {
    id: "disease-prediction",
    tag: "PREDICTIVE INTELLIGENCE",
    title: "AI Disease Prediction",
    description: "A research goal is to help keepers recognise patterns worth discussing with their vet.",
    tagColor: "text-rose-600 bg-rose-50 border-rose-200",

    popupDetails: {
      overview: "Explore how past observations and regional reports could support a conversation with a veterinarian.",
      highlights: [
        "Outbreak risk heatmaps",
        "Biosecurity quarantine protocol generator",
        "Automated veterinary alert sharing"
      ],
      statLabel: "Development status",
      statValue: "Planned"
    }
  }
];
