import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  const [tripResult, participantsResult, itineraryResult] = await Promise.all([
    supabase.from("trips").select("*").eq("id", id).single(),
    supabase
      .from("participants")
      .select("*")
      .eq("trip_id", id)
      .order("submitted_at", { ascending: true }),
    supabase
      .from("itineraries")
      .select("*")
      .eq("trip_id", id)
      .order("generated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (tripResult.error || !tripResult.data) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  return NextResponse.json({
    trip: tripResult.data,
    participants: participantsResult.data ?? [],
    itinerary: itineraryResult.data ?? null,
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const body = await request.json();
  const { status } = body;

  const { data, error } = await supabase
    .from("trips")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
