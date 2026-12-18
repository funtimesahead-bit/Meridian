import type { Metadata } from "next";
import { LazyTrueSize } from "@/components/lazy";

export const metadata: Metadata = {
  title: "True Size",
  description: "Compare any two countries at their real relative size.",
};

export default function TrueSizePage() {
  return (
    <main>
      <LazyTrueSize />
    </main>
  );
}
