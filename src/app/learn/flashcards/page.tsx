import type { Metadata } from "next";
import { LazyFlashcards } from "@/components/lazy";

export const metadata: Metadata = {
  title: "Flashcards",
  description: "Flashcards for every country's capital and flag, and the US states.",
};

export default function FlashcardsPage() {
  return (
    <main>
      <LazyFlashcards />
    </main>
  );
}
