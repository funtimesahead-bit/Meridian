import type { Metadata } from "next";
import { LazyContinentDash } from "@/components/lazy";

export const metadata: Metadata = {
  title: "Continent Dash",
  description: "Pick the continent of each country that flashes up, against the clock.",
};

export default function ContinentDashPage() {
  return (
    <main>
      <LazyContinentDash />
    </main>
  );
}
