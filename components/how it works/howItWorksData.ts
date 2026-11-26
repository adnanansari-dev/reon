export interface WorkStep {
  step: string; // e.g., "01"
  title: string;
  description: string;
  image?: string; // Path to image in /image/ or /rec/
}

export const stepsData: WorkStep[] = [
  {
    step: "01",
    title: "Record a Farm Observation",
    description: "A keeper would add notes to an animal profile during farm rounds.",

  },
  {
    step: "02",
    title: "Review Changes",
    description: "A timeline would bring recent observations together for review.",

  },
  {
    step: "03",
    title: "Plan a Follow-Up",
    description: "Reminders would help keepers follow up with their veterinarian.",

  },
  {
    step: "04",
    title: "Keep Visit Notes",
    description: "Shared notes would keep vet-directed care and follow-up dates together.",

  }
];
