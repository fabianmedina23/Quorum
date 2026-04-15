import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const trip_id = params.id;
  const body = await request.json();

  const {
    name,
    arrival,
    departure,
    must_dos,
    hard_nos,
    budget,
    transportation,
    energy_style,
  } = body;

  if (!name || !arrival || !departure || !budget || !transportation || !energy_style) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 }
    );
  }

  // Verify trip exists
  const { error: tripError } = await supabase
    .from("trips")
    .select("id")
    .eq("id", trip_id)
    .single();

  if (tripError) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  const { data, error } = await supabase
    .from("participants")
    .insert({
      trip_id,
      name,
      arrival,
      departure,
      must_dos: must_dos ?? "",
      hard_nos: hard_nos ?? "",
      budget,
      transportation,
      energy_style,
    })
    .select()
    .single();

  if (error) {
    console.error("Error adding participant:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
