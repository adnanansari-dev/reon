"use client";

import LandingDialog from "@/components/ui/LandingDialog";
import { VetBenefit } from "./vetData";

interface VetModalProps {
  benefit: VetBenefit;
  onClose: () => void;
}

export default function VetModal({ benefit, onClose }: VetModalProps) {
  return <LandingDialog {...benefit} onClose={onClose} />;
}
