import type { Metadata } from "next";
import { LazyOddOneOut } from "@/components/lazy";

export const metadata: Metadata = {
  title: "Odd One Out",
  description: "Four countries; pick the one that doesn't share what the other three do.",
};

export default function OddOneOutPage() {
  return (
    <main>
      <LazyOddOneOut />
    </main>
  );
}
