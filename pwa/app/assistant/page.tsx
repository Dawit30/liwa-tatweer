import type { Metadata } from "next";
import { AssistantView } from "@/components/views/AssistantView";

export const metadata: Metadata = { title: "Farmer assistant" };

export default function AssistantPage() {
  return <AssistantView />;
}
