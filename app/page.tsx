"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Users,
  Sparkles,
  ArrowRight,
  Calendar,
  Star,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  const router = useRouter();
  const [hovered, setHovered] = useState<number | null>(null);

  const features = [
    {
      icon: Users,
      title: "Collect everyone's input",
      description:
        "Share a link — no account needed. Each person fills out their dates, must-dos, hard no's, and budget.",
    },
    {
      icon: Sparkles,
      title: "AI builds the itinerary",
      description:
        "Claude synthesizes everyone's preferences into a fair, optimized day-by-day plan that actually works.",
    },
    {
      icon: MapPin,
      title: "See it on a map",
      description:
        "Activities are clustered geographically. No wasted time crisscrossing the city.",
    },
    {
      icon: Calendar,
      title: "Respects real schedules",
      description:
        "Only plans during the window everyone's actually there. Handles staggered arrivals automatically.",
    },
  ];

  const steps = [
    {
      number: "01",
      title: "Create your trip",
      description: "Enter a destination and get a shareable link in seconds.",
    },
    {
      number: "02",
      title: "Everyone responds",
      description:
        "Send the link. Each person fills out their preferences — takes 2 minutes.",
    },
    {
      number: "03",
      title: "Generate the plan",
      description:
        "When everyone's in, hit Generate. Get a detailed itinerary built for your specific group.",
    },
  ];

  const testimonials = [
    {
      quote:
        "We used to spend hours in a group chat arguing about what to do. Quorum just figured it out.",
      author: "Maya K.",
      trip: "Barcelona, 5 people",
    },
    {
      quote:
        "It even handled the fact that two of us arrived a day late. The itinerary was perfect.",
      author: "James T.",
      trip: "Tokyo, 4 people",
    },
    {
      quote: "Split activities for the museum-haters and the museum-lovers. Genius.",
      author: "Priya M.",
      trip: "Rome, 6 people",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 bg-background/80 backdrop-blur-sm border-b border-border/50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
            <MapPin className="w-4 h-4 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <span className="font-semibold text-foreground tracking-tight">Quorum</span>
        </div>
        <Button
          onClick={() => router.push("/trips/new")}
          size="sm"
          className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-5 transition-all duration-200"
        >
          Plan a Trip
        </Button>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-24 px-6 text-center max-w-4xl mx-auto">
        <div
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent text-accent-foreground text-xs font-medium mb-8 opacity-0 animate-fade-in"
          style={{ animationDelay: "0.1s", animationFillMode: "forwards" }}
        >
          <Star className="w-3 h-3" />
          Group travel, finally figured out
        </div>

        <h1
          className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-foreground leading-[1.05] mb-6 opacity-0 animate-fade-up"
          style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}
        >
          Plan a group trip
          <br />
          <span className="text-primary">everyone agrees on.</span>
        </h1>

        <p
          className="text-lg text-muted-foreground max-w-xl mx-auto mb-10 leading-relaxed opacity-0 animate-fade-up"
          style={{ animationDelay: "0.35s", animationFillMode: "forwards" }}
        >
          Share a link, collect preferences, and let AI generate a fair
          day-by-day itinerary built around your group — not a generic tourist
          guide.
        </p>

        <div
          className="flex flex-col sm:flex-row items-center justify-center gap-3 opacity-0 animate-fade-up"
          style={{ animationDelay: "0.5s", animationFillMode: "forwards" }}
        >
          <Button
            onClick={() => router.push("/trips/new")}
            size="lg"
            className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-8 h-12 text-base font-medium transition-all duration-200 shadow-sm hover:shadow-md group"
          >
            Plan a Trip
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-0.5 transition-transform" />
          </Button>
          <p className="text-sm text-muted-foreground">
            No account needed &middot; Free to try
          </p>
        </div>

        {/* Hero visual */}
        <div
          className="mt-16 opacity-0 animate-fade-up"
          style={{ animationDelay: "0.65s", animationFillMode: "forwards" }}
        >
          <HeroCard />
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 px-6 border-t border-border/50">
        <div className="max-w-4xl mx-auto">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest text-center mb-3">
            How it works
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-center text-foreground mb-16">
            Three steps to a real plan
          </h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {steps.map((step, i) => (
              <div key={i} className="text-center sm:text-left">
                <span className="text-4xl font-bold text-border">{step.number}</span>
                <h3 className="text-lg font-semibold text-foreground mt-3 mb-2">
                  {step.title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-6 bg-muted/30 border-t border-border/50">
        <div className="max-w-4xl mx-auto">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest text-center mb-3">
            Features
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-center text-foreground mb-16">
            Built for real group dynamics
          </h2>
          <div className="grid sm:grid-cols-2 gap-6">
            {features.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <div
                  key={i}
                  className="bg-card rounded-2xl p-6 border border-border/60 shadow-sm hover:shadow-md transition-all duration-200 cursor-default"
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-colors duration-200 ${
                      hovered === i ? "bg-primary" : "bg-accent"
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 transition-colors duration-200 ${
                        hovered === i ? "text-primary-foreground" : "text-accent-foreground"
                      }`}
                    />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* What it handles */}
      <section className="py-24 px-6 border-t border-border/50">
        <div className="max-w-4xl mx-auto grid sm:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
              Smart planning
            </p>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              It handles the messy stuff
            </h2>
            <p className="text-muted-foreground mb-8 leading-relaxed">
              Group trips fall apart because of conflicting constraints. Quorum
              was designed specifically to handle them.
            </p>
            <ul className="space-y-3">
              {[
                "Staggered arrivals and early departures",
                "Mixed budgets in the same group",
                "Hard no's respected for every person",
                "Split activities when preferences diverge",
                "Opening hours and logical daily timing",
                "Geographic clustering to cut down travel time",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-foreground">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-muted/40 rounded-2xl p-6 border border-border/60">
            <p className="text-xs font-mono text-muted-foreground mb-4 uppercase tracking-wider">
              Sample itinerary block
            </p>
            <SampleItineraryPreview />
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-6 bg-muted/30 border-t border-border/50">
        <div className="max-w-4xl mx-auto">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest text-center mb-3">
            From travelers
          </p>
          <h2 className="text-3xl font-bold text-center text-foreground mb-16">
            Less group chat, more actual trip
          </h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <div
                key={i}
                className="bg-card rounded-2xl p-6 border border-border/60 shadow-sm"
              >
                <p className="text-sm text-foreground leading-relaxed mb-4">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div>
                  <p className="text-sm font-semibold text-foreground">{t.author}</p>
                  <p className="text-xs text-muted-foreground">{t.trip}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 border-t border-border/50">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-foreground mb-4">
            Ready to plan your trip?
          </h2>
          <p className="text-muted-foreground mb-8">
            Takes 30 seconds to set up. Your group does the rest.
          </p>
          <Button
            onClick={() => router.push("/trips/new")}
            size="lg"
            className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-10 h-12 text-base font-medium transition-all duration-200 shadow-sm hover:shadow-md group"
          >
            Plan a Trip
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-0.5 transition-transform" />
          </Button>
          <p className="text-xs text-muted-foreground mt-4">
            No account. No download. Just a link.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 px-6 py-8">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
              <MapPin className="w-3.5 h-3.5 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <span className="font-semibold text-sm text-foreground">Quorum</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Group travel planning, powered by AI.
          </p>
        </div>
      </footer>
    </div>
  );
}

function HeroCard() {
  return (
    <div className="max-w-2xl mx-auto bg-card rounded-2xl border border-border/60 shadow-xl overflow-hidden text-left">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border/60">
        <div>
          <p className="font-semibold text-sm text-foreground">Barcelona Trip</p>
          <p className="text-xs text-muted-foreground">June 12–17 · 4 people</p>
        </div>
        <span className="text-xs font-medium text-primary bg-accent px-2.5 py-1 rounded-full">
          Day 2 of 5
        </span>
      </div>

      {/* Day blocks */}
      <div className="p-5 space-y-3">
        {[
          {
            time: "10:00 AM",
            title: "La Boqueria Market",
            detail: "Food & exploration · ~1.5 hrs · $",
            tag: "All 4",
            tagColor: "bg-primary/10 text-primary",
          },
          {
            time: "12:30 PM",
            title: "Tapas at El Xampanyet",
            detail: "Lunch · ~1 hr · $$",
            tag: "All 4",
            tagColor: "bg-primary/10 text-primary",
          },
          {
            time: "2:00 PM",
            title: "Sagrada Família",
            detail: "Activity · ~2 hrs · $$",
            tag: "Maya, James",
            tagColor: "bg-amber-100 text-amber-700",
          },
          {
            time: "2:00 PM",
            title: "Park Güell",
            detail: "Activity · ~2 hrs · $",
            tag: "Priya, Sam",
            tagColor: "bg-amber-100 text-amber-700",
          },
          {
            time: "7:00 PM",
            title: "Dinner — El Nacional",
            detail: "Group dinner · ~2 hrs · $$$",
            tag: "All 4",
            tagColor: "bg-primary/10 text-primary",
          },
        ].map((block, i) => (
          <div
            key={i}
            className={`flex items-start gap-4 p-3.5 rounded-xl border ${
              block.tag !== "All 4"
                ? "border-amber-200/60 bg-amber-50/50"
                : "border-border/60 bg-background"
            }`}
          >
            <span className="text-xs text-muted-foreground font-mono w-16 flex-shrink-0 pt-0.5">
              {block.time}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{block.title}</p>
              <p className="text-xs text-muted-foreground">{block.detail}</p>
            </div>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${block.tagColor}`}
            >
              {block.tag}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SampleItineraryPreview() {
  return (
    <div className="space-y-3">
      {[
        { time: "Morning", title: "Old Town walk + breakfast", who: "All", cost: "$" },
        { time: "Afternoon", title: "Beach — split group", who: "Split", cost: "Free" },
        { time: "Evening", title: "Rooftop dinner", who: "All", cost: "$$$" },
      ].map((item, i) => (
        <div key={i} className="flex items-center gap-3 text-sm">
          <span className="w-20 text-xs text-muted-foreground flex-shrink-0">{item.time}</span>
          <span className="flex-1 font-medium text-foreground text-sm">{item.title}</span>
          <span
            className={`text-xs px-2 py-0.5 rounded-full ${
              item.who === "Split"
                ? "bg-amber-100 text-amber-700"
                : "bg-primary/10 text-primary"
            }`}
          >
            {item.who}
          </span>
          <span className="text-xs text-muted-foreground w-8 text-right">{item.cost}</span>
        </div>
      ))}
    </div>
  );
}
