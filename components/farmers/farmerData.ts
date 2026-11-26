export interface FarmerBenefit {
  id: string;
  tag: string;
  tagColor: string;
  title: string;
  shortDesc: string;
  icon: string;
  statValue: string;
  statLabel: string;
  popupDetails: {
    overview: string;
    highlights: string[];
  };
}

export const farmerBenefits: FarmerBenefit[] = [
  {
    id: "camera-health-scan",
    tag: "PHONE CAMERA AI",
    tagColor: "bg-blue-50 text-blue-700 border-blue-200",
    title: "AI Visual Health Scan",
    shortDesc: "A planned camera journal would help document changes in posture and appearance.",
    icon: "📱",
    statValue: "Planned",
    statLabel: "Development status",
    popupDetails: {
      overview: "Compare dated observations of the same animal over time.",
      highlights: [
        "Photos taken with a smartphone camera",
        "Instant body condition scoring (BCS) and posture analysis",
        "Saves historic photo timelines for every animal in your herd"
      ]
    }
  },
  {
    id: "gps-pasture-pin",
    tag: "BUILT-IN PHONE GPS",
    tagColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
    title: "Smart Pasture Geo-Tagging",
    shortDesc: "A planned pasture map would let keepers pin a sighting during their rounds.",
    icon: "📍",
    statValue: "Planned",
    statLabel: "Development status",
    popupDetails: {
      overview: "Attach a location to an observation and share it with the farm team.",
      highlights: [
        "Interactive pasture map with visual herd sighting history",
        "Offline GPS logging that syncs automatically when back in Wi-Fi range",
        "Share exact animal location pins directly with team members"
      ]
    }
  },
  {
    id: "acoustic-monitoring",
    tag: "AUDIO AI ANALYSIS",
    tagColor: "bg-amber-50 text-amber-700 border-amber-200",
    title: "Acoustic Symptom Detector",
    shortDesc: "A planned audio journal would let a keeper save and compare barn sounds.",
    icon: "🎙️",
    statValue: "Planned",
    statLabel: "Development status",
    popupDetails: {
      overview: "Keep a recording alongside the date and the observations that prompted it.",
      highlights: [
        "Dated audio clips for comparison",
        "Notes about background noise",
        "Generates simple sound analysis reports for your veterinarian"
      ]
    }
  },
  {
    id: "instant-tele-vet",
    tag: "DIRECT TELE-VET",
    tagColor: "bg-purple-50 text-purple-700 border-purple-200",
    title: "1-Tap Vet Consultation",
    shortDesc: "A planned consultation request would collect photos and notes for a veterinarian.",
    icon: "🩺",
    statValue: "Planned",
    statLabel: "Development status",
    popupDetails: {
      overview: "Gather a short case history before contacting a veterinarian.",
      highlights: [
        "Direct photo & video attachment with pre-filled AI symptom logs",
        "In-app video calling and digital prescription management",
        "Complete historical medical records stored right in your pocket"
      ]
    }
  }
];
