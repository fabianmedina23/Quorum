export interface Trip {
  id: string;
  name: string;
  destination: string;
  creator_email: string;
  status: "collecting" | "generating" | "ready";
  created_at: string;
}

export interface Participant {
  id: string;
  trip_id: string;
  name: string;
  arrival: string;
  departure: string;
  must_dos: string;
  hard_nos: string;
  budget: "$" | "$$" | "$$$" | "$$$$";
  transportation: "walking" | "public-transit" | "uber-lyft" | "rental-car";
  energy_style: "early-bird" | "normal" | "night-owl";
  submitted_at: string;
}

export interface ItineraryBlock {
  time: string;
  title: string;
  description: string;
  location: string;
  duration_minutes: number;
  estimated_cost: string;
  attendees: string[] | "all";
  is_split: boolean;
  category: "food" | "activity" | "transport" | "free_time";
}

export interface ItineraryDay {
  date: string;
  blocks: ItineraryBlock[];
}

export interface ItineraryContent {
  days: ItineraryDay[];
  unresolved_conflicts: string[];
  trip_notes: string;
}

export interface Itinerary {
  id: string;
  trip_id: string;
  generated_at: string;
  content: ItineraryContent;
}
