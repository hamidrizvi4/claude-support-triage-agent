import type { Metadata } from "next";
import { getQueueTickets, getToolCallsByTicket } from "@/lib/data/queries";
import { QueueView } from "@/components/queue/QueueView";

export const metadata: Metadata = {
  title: "Review queue",
  description: "Demo review queue: synthetic Claude API support tickets triaged by the agent, with drafts, citations and the full trace.",
  // Demo data that any visitor can change; the intro page is what search should find.
  robots: { index: false },
};

// Reviews mutate this list, so never serve it from the build cache.
export const dynamic = "force-dynamic";

export default async function QueuePage() {
  const [tickets, toolCallsByTicket] = await Promise.all([
    getQueueTickets(),
    getToolCallsByTicket(),
  ]);

  return <QueueView tickets={tickets} toolCallsByTicket={toolCallsByTicket} />;
}
