import type { Metadata } from "next";
import { LazyAtlas } from "@/components/lazy";

export const metadata: Metadata = {
  title: "Atlas",
  description: "Click any country for its flag, capital, neighbours and biggest cities.",
};

export default function AtlasPage() {
  return (
    <main>
      <LazyAtlas />
    </main>
  );
}
