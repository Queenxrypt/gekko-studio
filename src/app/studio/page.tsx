import type { Metadata } from "next";
import { SectionPlaceholder } from "@/components/SectionPlaceholder";
import { SelectedProducts } from "@/components/selection/SelectedProducts";

export const metadata: Metadata = { title: "Studio | Gekko Studio" };

export default function StudioPage() {
  return (
    <SectionPlaceholder id="studio">
      <SelectedProducts list="studio" sectionName="Studio" />
    </SectionPlaceholder>
  );
}
