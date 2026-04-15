import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { supabase } from "@/lib/supabase";
import type { Participant, ItineraryContent } from "@/lib/types";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

function formatParticipant(p: Participant): string {
  const arrival = new Date(p.arrival).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const departure = new Date(p.departure).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return `
- Name: ${p.name}
  Arrives: ${arrival}
  Departs: ${departure}
  Must-dos: ${p.must_dos || "None specified"}
  Hard no's: ${p.hard_nos || "None specified"}
  Budget: ${p.budget}
  Transportation: ${p.transportation}
  Energy style: ${p.energy_style}`.trim();
}

function calculateOverlap(participants: Participant[]): { start: Date; end: Date } | null {
  if (participants.length === 0) return null;

  const latestArrival = participants.reduce((latest, p) => {
    const arrival = new Date(p.arrival);
    return arrival > latest ? arrival : latest;
  }, new Date(participants[0].arrival));

  const earliestDeparture = participants.reduce((earliest, p) => {
    const departure = new Date(p.departure);
    return departure < earliest ? departure : earliest;
  }, new Date(participants[0].departure));

  if (latestArrival >= earliestDeparture) return null;
  return { start: latestArrival, end: earliestDeparture };
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const trip_id = params.id;
  const body = await request.json().catch(() => ({}));
  const regenerationNotes: string = body.notes ?? "";

  // Fetch trip and participants
  const [tripResult, participantsResult] = await Promise.all([
    supabase.from("trips").select("*").eq("id", trip_id).single(),
    supabase.from("participants").select("*").eq("trip_id", trip_id).order("submitted_at"),
  ]);

  if (tripResult.error || !tripResult.data) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  const trip = tripResult.data;
  const participants: Participant[] = participantsResult.data ?? [];

  if (participants.length < 1) {
    return NextResponse.json(
      { error: "Need at least one participant to generate an itinerary" },
      { status: 400 }
    );
  }

  // Mark trip as generating
  await supabase
    .from("trips")
    .update({ status: "generating" })
    .eq("id", trip_id);

  const overlap = calculateOverlap(participants);
  const overlapText = overlap
    ? `${overlap.start.toLocaleDateString("en-US", { dateStyle: "full" })} to ${overlap.end.toLocaleDateString("en-US", { dateStyle: "full" })}`
    : "Participants have varying schedules — plan for the maximum possible overlap";

  const prompt = `You are a world-class travel planner. Here is the data for a group trip to ${trip.destination}:${regenerationNotes ? `\n\nIMPORTANT: This is a regeneration. Please incorporate this feedback from the group: "${regenerationNotes}"` : ""}

Trip name: ${trip.name}
Destination: ${trip.destination}
Number of participants: ${participants.length}
Overlap window (when everyone is present): ${overlapText}

Participants:
${participants.map(formatParticipant).join("\n\n")}

Generate a detailed day-by-day itinerary in valid JSON format. Requirements:
- Only schedule activities during the overlap window when everyone is present
- Cluster activities geographically to minimize unnecessary travel
- Distribute each person's must-dos fairly across the trip
- Identify natural split opportunities where group preferences diverge (2 people go here, 3 go there, regroup for dinner)
- Respect logical opening hours and timing
- Build in buffer time — do NOT over-schedule. Maximum 4-5 activities per day
- Flag any conflicts you could not resolve
- For each activity include a real location address or area
- Estimate realistic costs per person

Use exactly this JSON structure and respond with valid JSON only, no markdown:

{
  "days": [
    {
      "date": "YYYY-MM-DD",
      "blocks": [
        {
          "time": "10:00 AM",
          "title": "Activity name",
          "description": "Brief description of the activity",
          "location": "Address or neighborhood name",
          "duration_minutes": 90,
          "estimated_cost": "$15–20 per person",
          "attendees": "all",
          "is_split": false,
          "category": "food"
        }
      ]
    }
  ],
  "unresolved_conflicts": ["Description of any preference conflicts that could not be resolved"],
  "trip_notes": "Overall notes, tips, and observations about this group's trip"
}

Note: "attendees" can be either the string "all" or an array of participant names like ["Alice", "Bob"] for split activities. Category must be one of: food, activity, transport, free_time.`;

  try {
    const stream = anthropic.messages.stream({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
      system:
        "You are a world-class travel planner. Always respond with valid JSON only — no markdown code fences, no explanation, just the JSON object.",
    });

    const message = await stream.finalMessage();

    const textBlock = message.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      throw new Error("No text content in response");
    }

    // Strip any accidental markdown fences
    const raw = textBlock.text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
    const itineraryContent: ItineraryContent = JSON.parse(raw);

    // Save itinerary
    const { data: itinerary, error: saveError } = await supabase
      .from("itineraries")
      .insert({ trip_id, content: itineraryContent })
      .select()
      .single();

    if (saveError) {
      throw new Error(`Failed to save itinerary: ${saveError.message}`);
    }

    // Update trip status
    await supabase.from("trips").update({ status: "ready" }).eq("id", trip_id);

    return NextResponse.json(itinerary);
  } catch (err) {
    // Reset status on failure
    await supabase.from("trips").update({ status: "collecting" }).eq("id", trip_id);

    const message = err instanceof Error ? err.message : "Generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
