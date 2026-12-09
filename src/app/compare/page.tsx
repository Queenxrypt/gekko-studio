import type { Metadata } from "next";
import { SectionPlaceholder } from "@/components/SectionPlaceholder";
import { SelectedProducts } from "@/components/selection/SelectedProducts";

export const metadata: Metadata = { title: "Compare | Gekko Studio" };

export default function ComparePage() {
  return (
    <SectionPlaceholder id="compare">
      <SelectedProducts list="compare" sectionName="Compare" />
    </SectionPlaceholder>
  );
}
