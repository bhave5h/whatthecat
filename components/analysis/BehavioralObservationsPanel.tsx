"use client";

import { Activity, AlertCircle, HelpCircle } from "lucide-react";
import type {
  CatIdentity,
  ObservationItem,
} from "@/lib/ai/schemas/cat-analysis";
import { cn, formatPreciseTimecode } from "@/lib/utils/cn";

interface BehavioralObservationsPanelProps {
  observations: ObservationItem[];
  possibleInterpretations: string[];
  limitations: string[];
  cats: CatIdentity[];
  currentTime: number;
  onSeek: (time: number) => void;
}

export function BehavioralObservationsPanel({
  observations,
  possibleInterpretations,
  limitations,
  cats,
  currentTime,
  onSeek,
}: BehavioralObservationsPanelProps) {
  return (
    <section
      aria-labelledby="observations-heading"
      className="rounded-xl border border-neutral-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-cyan-700" />
          <h3
            id="observations-heading"
            className="text-sm font-semibold tracking-tight text-neutral-900"
          >
            Behavioral observations
          </h3>
        </div>
        <span className="text-[11px] text-neutral-500">
          Observed vs. interpreted
        </span>
      </div>

      {/* Direct Observations */}
      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
          Direct observations
        </p>

        {observations.length === 0 ? (
          <p className="rounded-lg border border-neutral-200 bg-[#FAF9F6] px-3 py-2 text-xs text-neutral-600">
            No distinct behavioral cues were logged for this clip.
          </p>
        ) : (
          <ul className="space-y-2">
            {observations.map((obs) => {
              const cat = obs.catId
                ? cats.find((c) => c.id === obs.catId)
                : null;
              const isNear = Math.abs(currentTime - obs.timestamp) < 0.75;
              return (
                <li key={obs.id}>
                  <button
                    type="button"
                    onClick={() => onSeek(obs.timestamp)}
                    className={cn(
                      "w-full rounded-lg border p-2.5 text-left transition-colors",
                      isNear
                        ? "border-cyan-300 bg-cyan-50/60"
                        : "border-neutral-200/80 bg-[#FAF9F6] hover:bg-neutral-100/70"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-neutral-600 border border-neutral-200">
                          {formatPreciseTimecode(obs.timestamp)}
                        </span>
                        {cat && (
                          <span className="text-[11px] font-semibold text-neutral-800">
                            {cat.name}
                          </span>
                        )}
                      </div>
                      <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-cyan-800 border border-cyan-200/70">
                        {obs.evidence}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-800">
                      {obs.description}
                    </p>
                    {obs.possibleInterpretation && (
                      <p className="mt-1 text-[11px] italic text-neutral-500">
                        Possible interpretation: {obs.possibleInterpretation}
                      </p>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Possible Interpretations */}
      {possibleInterpretations.length > 0 && (
        <div className="space-y-2 border-t border-neutral-100 pt-3">
          <div className="flex items-center gap-1.5">
            <HelpCircle className="h-3.5 w-3.5 text-neutral-500" />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              Possible interpretations (not established facts)
            </p>
          </div>
          <ul className="space-y-1.5 text-xs leading-relaxed text-neutral-600">
            {possibleInterpretations.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-neutral-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Limitations */}
      <div className="rounded-lg border border-neutral-200 bg-[#FAF9F6] p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-600">
          <AlertCircle className="h-3.5 w-3.5 text-orange-600" />
          <span>Limitations &amp; accuracy notes</span>
        </div>
        <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-neutral-600">
          {limitations.map((note, idx) => (
            <li key={idx}>• {note}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
