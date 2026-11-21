import type { Metadata } from "next";
import { LazyHigherLower } from "@/components/lazy";

export const metadata: Metadata = {
  title: "Higher or Lower",
  description: "Is the next city bigger or smaller? Keep your streak going.",
};

export default function HigherLowerPage() {
  return (
    <main>
      <LazyHigherLower />
    </main>
  );
}
