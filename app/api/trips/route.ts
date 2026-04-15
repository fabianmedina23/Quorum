import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, destination, creator_email } = body;

  if (!name || !destination || !creator_email) {
    return NextResponse.json(
      { error: "name, destination, and creator_email are required" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("trips")
    .insert({ name, destination, creator_email, status: "collecting" })
    .select()
    .single();

  if (error) {
    console.error("Error creating trip:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
