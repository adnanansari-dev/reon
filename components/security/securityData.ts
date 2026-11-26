export interface SecurityFeature {
  id: string;
  title: string;
  description: string;
  icon: string; // Type identifier for SVG rendering
}

export const securityFeatures: SecurityFeature[] = [
  {
    id: "protected-records",
    title: "Protected Health Records",
    description: "Planned access controls would let farm owners choose who can read an animal’s history.",
    icon: "shield"
  },
  {
    id: "implementation-support",
    title: "Implementation Support",
    description: "We plan to help keepers move paper notes into digital animal profiles.",
    icon: "support"
  },
  {
    id: "data-sovereignty",
    title: "Data Sovereignty",
    description: "We plan to document how farm records are stored, shared and removed before record keeping launches.",
    icon: "globe"
  }
];
