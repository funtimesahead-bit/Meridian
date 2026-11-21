import type { Metadata } from "next";
import { LazyPairs } from "@/components/lazy";

export const metadata: Metadata = {
  title: "Pairs",
  description: "A memory game matching flags to countries and countries to capitals.",
};

export default function PairsPage() {
  return (
    <main>
      <LazyPairs />
    </main>
  );
}
