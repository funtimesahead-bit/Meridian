import type { Metadata } from "next";
import { LazyDossier } from "@/components/lazy";

export const metadata: Metadata = {
  title: "Dossier",
  description: "A daily mystery country, revealed one clue at a time.",
};

export default function DossierPage() {
  return (
    <main>
      <LazyDossier />
    </main>
  );
}
