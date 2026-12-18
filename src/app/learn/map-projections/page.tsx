import type { Metadata } from "next";
import { LazyProjections } from "@/components/lazy";

export const metadata: Metadata = {
  title: "Map Projections",
  description: "The same world drawn six ways, and what each flat map distorts.",
};

export default function ProjectionsPage() {
  return (
    <main>
      <LazyProjections />
    </main>
  );
}
