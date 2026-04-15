"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import dynamic from "next/dynamic";
import {
  MapPin,
  ArrowLeft,
  Clock,
  DollarSign,
  Users,
  Sparkles,
  Loader2,
  ChevronDown,
  ChevronUp,
  UtensilsCrossed,
  Compass,
  Car,
  Coffee,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import type { Trip, Participant, Itinerary, ItineraryBlock, ItineraryDay } from "@/lib/types";

// Map is client-only — loaded dynamically
const MapView = dynamic(() => import("@/components/map-view"), {
  ssr: false,
  loading: () => (
    <div className="h-[320px] lg:h-[420px] rounded-2xl bg-muted/50 border border-border/60 animate-pulse" />
  ),
});

type TripData = {
  trip: Trip;
  participants: Participant[];
  itinerary: Itinerary | null;
};

type Period = "morning" | "afternoon" | "evening";

function getPeriod(timeStr: string): Period {
  const m = timeStr.match(/(\d+)(?::(\d+))?\s*(AM|PM)/i);
  if (!m) return "morning";
  let h = parseInt(m[1]);
  const isPM = m[3].toUpperCase() === "PM";
  if (isPM && h !== 12) h += 12;
  if (!isPM && h === 12) h = 0;
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}

const periodLabel: Record<Period, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

const categoryIcon: Record<string, React.ReactNode> = {
  food: <UtensilsCrossed className="w-3.5 h-3.5" />,
  activity: <Compass className="w-3.5 h-3.5" />,
  transport: <Car className="w-3.5 h-3.5" />,
  free_time: <Coffee className="w-3.5 h-3.5" />,
};

function formatDuration(mins: number): string {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function AttendeeBadge({
  attendees,
  participantCount,
  isSplit,
}: {
  attendees: string[] | "all";
  participantCount: number;
  isSplit: boolean;
}) {
  const label =
    attendees === "all"
      ? `All ${participantCount}`
      : (attendees as string[]).length <= 2
      ? (attendees as string[]).join(" & ")
      : `${(attendees as string[])[0]} +${(attendees as string[]).length - 1}`;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
        isSplit
          ? "bg-amber-100 text-amber-800"
          : "bg-primary/10 text-primary"
      }`}
    >
      <Users className="w-3 h-3" />
      {label}
    </span>
  );
}

function ActivityCard({
  block,
  index,
  participantCount,
}: {
  block: ItineraryBlock;
  index: number;
  participantCount: number;
}) {
  return (
    <div
      className={`rounded-xl border p-4 transition-shadow hover:shadow-sm ${
        block.is_split
          ? "bg-amber-50/60 border-amber-200/70"
          : "bg-card border-border/60"
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Time + number */}
        <div className="flex flex-col items-center flex-shrink-0 w-10 pt-0.5">
          <span className="text-xs font-mono text-muted-foreground leading-none">
            {block.time}
          </span>
          <div
            className={`mt-1.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0 ${
              block.is_split ? "bg-amber-500" : "bg-primary"
            }`}
          >
            {index + 1}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-foreground text-sm leading-snug">
              {block.title}
            </h3>
            <AttendeeBadge
              attendees={block.attendees}
              participantCount={participantCount}
              isSplit={block.is_split}
            />
          </div>

          {block.description && (
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              {block.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 mt-2.5">
            {block.location && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="w-3 h-3 flex-shrink-0" />
                <span className="truncate max-w-[180px]">{block.location}</span>
              </span>
            )}
            {block.duration_minutes > 0 && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                {formatDuration(block.duration_minutes)}
              </span>
            )}
            {block.estimated_cost && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <DollarSign className="w-3 h-3" />
                {block.estimated_cost}
              </span>
            )}
            {block.category && categoryIcon[block.category] && (
              <span
                className={`flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-md ${
                  block.is_split ? "bg-amber-100 text-amber-700" : "bg-muted text-muted-foreground"
                }`}
              >
                {categoryIcon[block.category]}
                {block.category.replace("_", " ")}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DayView({
  day,
  participantCount,
}: {
  day: ItineraryDay;
  participantCount: number;
}) {
  // Group blocks by period
  const grouped: Record<Period, { block: ItineraryBlock; originalIndex: number }[]> = {
    morning: [],
    afternoon: [],
    evening: [],
  };

  day.blocks.forEach((block, i) => {
    const period = getPeriod(block.time);
    grouped[period].push({ block, originalIndex: i });
  });

  const periods: Period[] = ["morning", "afternoon", "evening"];

  return (
    <div className="space-y-6">
      {periods.map((period) => {
        if (grouped[period].length === 0) return null;
        return (
          <div key={period}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {periodLabel[period]}
              </span>
              <div className="flex-1 h-px bg-border/60" />
            </div>
            <div className="space-y-3">
              {grouped[period].map(({ block, originalIndex }) => (
                <ActivityCard
                  key={originalIndex}
                  block={block}
                  index={originalIndex}
                  participantCount={participantCount}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function ItineraryPage() {
  const router = useRouter();
  const params = useParams();
  const tripId = params.id as string;

  const [data, setData] = useState<TripData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [showRegenerate, setShowRegenerate] = useState(false);
  const [regenNotes, setRegenNotes] = useState("");
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState("");

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/trips/${tripId}`);
      if (!res.ok) {
        setLoadError("Trip not found.");
        return;
      }
      const json: TripData = await res.json();
      setData(json);

      if (!json.itinerary) {
        router.push(`/trips/${tripId}`);
      }
    } catch {
      setLoadError("Could not load itinerary.");
    }
  }, [tripId, router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRegenerate = async () => {
    setRegenError("");
    setRegenerating(true);

    try {
      const res = await fetch(`/api/trips/${tripId}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: regenNotes }),
      });

      if (!res.ok) {
        const json = await res.json();
        setRegenError(json.error ?? "Regeneration failed");
        return;
      }

      // Refresh data and reset state
      await fetchData();
      setShowRegenerate(false);
      setRegenNotes("");
      setSelectedDayIdx(0);
    } catch {
      setRegenError("Network error — please try again");
    } finally {
      setRegenerating(false);
    }
  };

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">{loadError}</p>
          <Button onClick={() => router.push("/")} variant="ghost" className="mt-4">
            Go home
          </Button>
        </div>
      </div>
    );
  }

  if (!data?.itinerary) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const { trip, participants, itinerary } = data;
  const content = itinerary.content;
  const days = content.days ?? [];
  const selectedDay = days[selectedDayIdx];

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-40 flex items-center justify-between px-6 py-3.5 bg-background/90 backdrop-blur-sm border-b border-border/50">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`/trips/${tripId}`)}
            className="gap-1.5 text-muted-foreground hover:text-foreground -ml-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div className="w-px h-4 bg-border" />
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
              <MapPin className="w-3.5 h-3.5 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <span className="font-semibold text-sm text-foreground tracking-tight hidden sm:block">
              Quorum
            </span>
          </div>
        </div>
        <Badge variant="secondary" className="text-xs">
          {participants.length} {participants.length === 1 ? "person" : "people"} · {trip.destination}
        </Badge>
      </nav>

      {/* Header */}
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-4">
        <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-1">
          Your itinerary
        </p>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">
          {trip.name}
        </h1>
        {content.trip_notes && (
          <p className="text-muted-foreground mt-2 text-sm max-w-2xl leading-relaxed">
            {content.trip_notes}
          </p>
        )}
      </div>

      {/* Day tabs */}
      <div className="max-w-6xl mx-auto px-6 mb-6">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {days.map((day, i) => {
            const date = new Date(day.date + "T12:00:00");
            const label = date.toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
            });
            return (
              <button
                key={i}
                onClick={() => setSelectedDayIdx(i)}
                className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-150 ${
                  selectedDayIdx === i
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-card border border-border/60 text-muted-foreground hover:text-foreground hover:border-primary/30"
                }`}
              >
                <span className="hidden sm:block">{label}</span>
                <span className="sm:hidden">Day {i + 1}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main content: activities + map */}
      {selectedDay && (
        <div className="max-w-6xl mx-auto px-6 mb-10">
          <div className="flex flex-col lg:flex-row gap-8 items-start">
            {/* Activities */}
            <div className="flex-1 min-w-0">
              <DayView day={selectedDay} participantCount={participants.length} />
            </div>

            {/* Map — sticky on desktop */}
            <div className="w-full lg:w-[420px] xl:w-[480px] lg:flex-shrink-0 lg:sticky lg:top-[73px]">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Day map
              </p>
              <MapView
                key={selectedDayIdx}
                destination={trip.destination}
                blocks={selectedDay.blocks.filter((b) => b.location)}
                participantCount={participants.length}
              />

              {/* Split activity legend */}
              {selectedDay.blocks.some((b) => b.is_split) && (
                <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-primary" />
                    Group
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-amber-500" />
                    Split
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Unresolved conflicts */}
      {content.unresolved_conflicts?.length > 0 && (
        <div className="max-w-6xl mx-auto px-6 mb-8">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <p className="text-sm font-semibold text-amber-900">
                Unresolved conflicts
              </p>
            </div>
            <ul className="space-y-1.5">
              {content.unresolved_conflicts.map((conflict, i) => (
                <li key={i} className="text-sm text-amber-800 flex items-start gap-2">
                  <span className="mt-1 w-1 h-1 rounded-full bg-amber-500 flex-shrink-0" />
                  {conflict}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Regenerate section */}
      <div className="max-w-6xl mx-auto px-6 pb-16">
        <div className="bg-card rounded-2xl border border-border/60 overflow-hidden">
          <button
            onClick={() => setShowRegenerate(!showRegenerate)}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                <RefreshCw className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold text-foreground">
                  Regenerate itinerary
                </p>
                <p className="text-xs text-muted-foreground">
                  Add notes and let Claude revise the plan
                </p>
              </div>
            </div>
            {showRegenerate ? (
              <ChevronUp className="w-5 h-5 text-muted-foreground" />
            ) : (
              <ChevronDown className="w-5 h-5 text-muted-foreground" />
            )}
          </button>

          {showRegenerate && (
            <div className="px-5 pb-5 pt-1 border-t border-border/60 space-y-4">
              <Textarea
                placeholder="e.g. Add more food stops on day 2, we want to see a sunset, replace the museum with something outdoors…"
                value={regenNotes}
                onChange={(e) => setRegenNotes(e.target.value)}
                className="resize-none h-24 text-sm"
              />

              {regenError && (
                <div className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-3">
                  {regenError}
                </div>
              )}

              <Button
                onClick={handleRegenerate}
                disabled={regenerating}
                className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-medium transition-all group"
              >
                {regenerating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Regenerate
                  </>
                )}
              </Button>
              <p className="text-xs text-muted-foreground">
                The previous itinerary will be replaced.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
