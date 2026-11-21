import type { Metadata } from "next";
import { LazyHowFar } from "@/components/lazy";

export const metadata: Metadata = {
  title: "How Far?",
  description: "Guess the distance between two cities as the crow flies.",
};

export default function HowFarPage() {
  return (
    <main>
      <LazyHowFar />
    </main>
  );
}
