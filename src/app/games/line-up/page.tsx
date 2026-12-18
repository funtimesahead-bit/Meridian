import type { Metadata } from "next";
import { LazyLineUp } from "@/components/lazy";

export const metadata: Metadata = {
  title: "Line Up",
  description: "Put five cities in order of population.",
};

export default function LineUpPage() {
  return (
    <main>
      <LazyLineUp />
    </main>
  );
}
