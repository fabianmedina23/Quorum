"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  MapPin,
  Users,
  Copy,
  Check,
  Sparkles,
  Loader2,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Trip, Participant, Itinerary } from "@/lib/types";

type TripData = {
  trip: Trip;
  participants: Participant[];
  itinerary: Itinerary | null;
};

const STORAGE_KEY = (tripId: string) => `quorum-submitted-${tripId}`;

export default function TripPage() {
  const router = useRouter();
  const params = useParams();
  const tripId = params.id as string;

  const [data, setData] = useState<TripData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState("");

  // Participant form state
  const [form, setForm] = useState({
    name: "",
    arrival: "",
    departure: "",
    must_dos: "",
    hard_nos: "",
    budget: "",
    transportation: "",
    energy_style: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/trips/${tripId}`);
      if (!res.ok) {
        setLoadError("Trip not found.");
        return;
      }
      const json: TripData = await res.json();
      setData(json);

      // If itinerary is ready, redirect
      if (json.itinerary) {
        router.push(`/trips/${tripId}/itinerary`);
      }
    } catch {
      setLoadError("Could not load trip. Check your connection.");
    }
  }, [tripId, router]);

  useEffect(() => {
    fetchData();
    // Check if this browser already submitted
    const submitted = localStorage.getItem(STORAGE_KEY(tripId));
    if (submitted) setHasSubmitted(true);
  }, [fetchData, tripId]);

  // Poll while generating
  useEffect(() => {
    if (data?.trip.status !== "generating") return;
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, [data?.trip.status, fetchData]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmitParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);

    try {
      const res = await fetch(`/api/trips/${tripId}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error ?? "Something went wrong");
        return;
      }

      localStorage.setItem(STORAGE_KEY(tripId), "true");
      setHasSubmitted(true);
      setShowForm(false);
      await fetchData();
    } catch {
      setFormError("Network error — please try again");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerate = async () => {
    setGenError("");
    setGenerating(true);

    try {
      const res = await fetch(`/api/trips/${tripId}/generate`, {
        method: "POST",
      });

      if (!res.ok) {
        const json = await res.json();
        setGenError(json.error ?? "Generation failed");
        setGenerating(false);
        return;
      }

      // Redirect to itinerary page
      router.push(`/trips/${tripId}/itinerary`);
    } catch {
      setGenError("Network error — please try again");
      setGenerating(false);
    }
  };

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">{loadError}</p>
          <Button
            onClick={() => router.push("/")}
            variant="ghost"
            className="mt-4"
          >
            Go home
          </Button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const { trip, participants } = data;
  const shareUrl =
    typeof window !== "undefined" ? window.location.href : "";
  const isGenerating = trip.status === "generating";
  const canGenerate = participants.length >= 1 && !isGenerating;

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-border/50">
        <button
          onClick={() => router.push("/")}
          className="flex items-center gap-2 hover:opacity-80 transition-opacity"
        >
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
            <MapPin className="w-4 h-4 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <span className="font-semibold text-foreground tracking-tight">Quorum</span>
        </button>
      </nav>

      <div className="max-w-2xl mx-auto px-6 py-12 space-y-8">
        {/* Trip header */}
        <div>
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-1">
            Group trip
          </p>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            {trip.name}
          </h1>
          <p className="text-muted-foreground mt-1 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            {trip.destination}
          </p>
        </div>

        {/* Generating state */}
        {isGenerating && (
          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
            <p className="font-semibold text-foreground">Building your itinerary…</p>
            <p className="text-sm text-muted-foreground mt-1">
              Claude is crafting a day-by-day plan for your group. This takes
              about 15–30 seconds.
            </p>
          </div>
        )}

        {/* Share link */}
        <div className="bg-card rounded-2xl border border-border/60 p-5">
          <p className="text-sm font-medium text-foreground mb-1">
            Share this link with your group
          </p>
          <p className="text-xs text-muted-foreground mb-3">
            Everyone fills in their preferences here — no account needed.
          </p>
          <div className="flex items-center gap-2">
            <div className="flex-1 text-xs font-mono text-muted-foreground bg-muted/60 rounded-lg px-3 py-2.5 truncate">
              {shareUrl}
            </div>
            <Button
              onClick={handleCopyLink}
              variant="outline"
              size="sm"
              className="flex-shrink-0 rounded-lg h-9"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-primary" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="ml-1.5">{copied ? "Copied!" : "Copy"}</span>
            </Button>
          </div>
        </div>

        {/* Respondents */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">
              {participants.length === 0
                ? "No responses yet"
                : `${participants.length} ${
                    participants.length === 1 ? "person" : "people"
                  } responded`}
            </span>
          </div>

          {participants.length > 0 && (
            <div className="space-y-2">
              {participants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 py-3 px-4 bg-card rounded-xl border border-border/60"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-semibold text-primary">
                      {p.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(p.arrival).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}{" "}
                      →{" "}
                      {new Date(p.departure).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add preferences / form */}
        {!hasSubmitted ? (
          <div className="bg-card rounded-2xl border border-border/60 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowForm(!showForm)}
              className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors"
            >
              <div>
                <p className="font-semibold text-foreground text-left">
                  Add your preferences
                </p>
                <p className="text-xs text-muted-foreground text-left mt-0.5">
                  Fill in your dates, must-dos, and vibe — takes 2 minutes
                </p>
              </div>
              {showForm ? (
                <ChevronUp className="w-5 h-5 text-muted-foreground flex-shrink-0" />
              ) : (
                <ChevronDown className="w-5 h-5 text-muted-foreground flex-shrink-0" />
              )}
            </button>

            {showForm && (
              <form
                onSubmit={handleSubmitParticipant}
                className="px-5 pb-5 pt-1 space-y-4 border-t border-border/60"
              >
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Your name</Label>
                  <Input
                    placeholder="First name is fine"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    className="h-10"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">
                      Arrival date & time
                    </Label>
                    <Input
                      type="datetime-local"
                      value={form.arrival}
                      onChange={(e) =>
                        setForm({ ...form, arrival: e.target.value })
                      }
                      required
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">
                      Departure date & time
                    </Label>
                    <Input
                      type="datetime-local"
                      value={form.departure}
                      onChange={(e) =>
                        setForm({ ...form, departure: e.target.value })
                      }
                      required
                      className="h-10"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">
                    Must-dos{" "}
                    <span className="text-muted-foreground font-normal">
                      (optional)
                    </span>
                  </Label>
                  <Textarea
                    placeholder="I really want to try authentic local food and see a sunset view…"
                    value={form.must_dos}
                    onChange={(e) =>
                      setForm({ ...form, must_dos: e.target.value })
                    }
                    className="resize-none h-20 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">
                    Hard no&apos;s{" "}
                    <span className="text-muted-foreground font-normal">
                      (optional)
                    </span>
                  </Label>
                  <Textarea
                    placeholder="I don't do museums. No early mornings…"
                    value={form.hard_nos}
                    onChange={(e) =>
                      setForm({ ...form, hard_nos: e.target.value })
                    }
                    className="resize-none h-16 text-sm"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Budget</Label>
                    <select
                      value={form.budget}
                      onChange={(e) => setForm({ ...form, budget: e.target.value })}
                      required
                      className="h-10 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:opacity-50"
                    >
                      <option value="" disabled>Pick one</option>
                      <option value="$">$ Budget</option>
                      <option value="$$">$$ Mid-range</option>
                      <option value="$$$">$$$ Upscale</option>
                      <option value="$$$$">$$$$ Luxury</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Getting around</Label>
                    <select
                      value={form.transportation}
                      onChange={(e) => setForm({ ...form, transportation: e.target.value })}
                      required
                      className="h-10 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:opacity-50"
                    >
                      <option value="" disabled>Pick one</option>
                      <option value="walking">Walking</option>
                      <option value="public-transit">Public transit</option>
                      <option value="uber-lyft">Uber / Lyft</option>
                      <option value="rental-car">Rental car</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Energy</Label>
                    <select
                      value={form.energy_style}
                      onChange={(e) => setForm({ ...form, energy_style: e.target.value })}
                      required
                      className="h-10 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:opacity-50"
                    >
                      <option value="" disabled>Pick one</option>
                      <option value="early-bird">🌅 Early bird (7am)</option>
                      <option value="normal">☀️ Normal (10am)</option>
                      <option value="night-owl">🦉 Night owl (noon)</option>
                    </select>
                  </div>
                </div>

                {formError && (
                  <div className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-3">
                    {formError}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-medium transition-all"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Submit my preferences"
                  )}
                </Button>
              </form>
            )}
          </div>
        ) : (
          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-5 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-foreground">
                You&apos;re in! Preferences saved.
              </p>
              <p className="text-sm text-muted-foreground mt-0.5">
                Share the link above with the rest of your group.
              </p>
            </div>
          </div>
        )}

        {/* Generate button */}
        {!isGenerating && (
          <div className="pt-2">
            {participants.length === 0 ? (
              <div className="text-center py-6">
                <Clock className="w-8 h-8 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  Waiting for at least one person to respond before you can
                  generate.
                </p>
              </div>
            ) : (
              <div className="bg-card rounded-2xl border border-border/60 p-5">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">
                      Ready to generate
                    </p>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {participants.length === 1
                        ? "1 person has responded."
                        : `${participants.length} people have responded.`}{" "}
                      You can generate now or wait for more responses.
                    </p>
                  </div>
                </div>

                {genError && (
                  <div className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-3 mb-4">
                    {genError}
                  </div>
                )}

                <Button
                  onClick={handleGenerate}
                  disabled={!canGenerate || generating}
                  className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-base font-medium transition-all group"
                >
                  {generating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate Itinerary
                    </>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Takes 15–30 seconds · Powered by Claude AI
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
