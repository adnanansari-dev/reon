"use client";

import LandingDialog from "@/components/ui/LandingDialog";
import { FarmerBenefit } from "./farmerData";

interface FarmerModalProps {
  benefit: FarmerBenefit;
  onClose: () => void;
}

export default function FarmerModal({ benefit, onClose }: FarmerModalProps) {
  return <LandingDialog {...benefit} onClose={onClose} />;
}
