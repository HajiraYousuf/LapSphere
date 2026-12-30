
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";

import type { ReactionResult } from "../types/chemistry";
import { TubeSimulationCanvas } from "./TubeSimulationCanvas";

interface ReactionStageProps {
  reaction: ReactionResult | null;
  isLoading: boolean;
  isDarkTheme?: boolean;
  onMixReaction: (params: {
    prompt: string;
    tubeA: string;
    tubeB: string;
    temperatureC: number;
  }) => void | Promise<void>;
}

export function ReactionStage({
  reaction,
  isLoading,
  isDarkTheme = true,
  onMixReaction,
}: ReactionStageProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  const theme = {
    panel: isDarkTheme
      ? "border-white/10 bg-[#151126]"
      : "border-[#e8e3f4] bg-white shadow-sm",

    heading: isDarkTheme
      ? "text-white"
      : "text-[#211b36]",

    text: isDarkTheme
      ? "text-slate-300"
      : "text-[#514a65]",

    muted: isDarkTheme
      ? "text-slate-400"
      : "text-[#89829c]",

    subtle: isDarkTheme
      ? "text-slate-500"
      : "text-[#9992a9]",

    divider: isDarkTheme
      ? "border-white/10"
      : "border-[#eeeaf7]",

    violetSoft: isDarkTheme
      ? "bg-violet-500/15"
      : "bg-violet-50",

    violetBorder: isDarkTheme
      ? "border-violet-400/20"
      : "border-violet-200",

    violetText: isDarkTheme
      ? "text-violet-300"
      : "text-violet-700",

    resetButton: isDarkTheme
      ? "border-white/10 text-slate-300 hover:bg-white/5"
      : "border-[#e8e3f4] text-[#716a87] hover:bg-[#f7f5fc]",

    inactiveStep: isDarkTheme
      ? "border-white/10 bg-white/[0.02]"
      : "border-[#eeeaf5] bg-[#fcfbfe]",

    activeStep: isDarkTheme
      ? "border-violet-400/40 bg-violet-500/10"
      : "border-violet-300 bg-violet-50/70",

    completedStep: isDarkTheme
      ? "border-emerald-500/20 bg-emerald-500/5"
      : "border-emerald-100 bg-emerald-50/40",

    activeStepText: isDarkTheme
      ? "text-violet-200"
      : "text-[#30234e]",

    completedStepText: isDarkTheme
      ? "text-emerald-300"
      : "text-emerald-800",

    inactiveStepText: isDarkTheme
      ? "text-slate-400"
      : "text-[#686179]",

    stepNumber: isDarkTheme
      ? "border-white/20 text-slate-400"
      : "border-[#d9d3e8] text-[#9b94ac]",

    progressTrack: isDarkTheme
      ? "bg-white/10"
      : "bg-[#f0edf8]",

    previousButton: isDarkTheme
      ? "border-white/10 text-slate-300 hover:bg-white/5"
      : "border-[#e7e1f1] text-[#514a65] hover:bg-[#f7f5fc]",

    resultMeta: isDarkTheme
      ? "text-slate-400"
      : "text-[#77718b]",

    resultValue: isDarkTheme
      ? "text-white"
      : "text-[#28213e]",

    reactantLabel: isDarkTheme
      ? "text-slate-500"
      : "text-[#918aa4]",

    reactantValue: isDarkTheme
      ? "text-slate-200"
      : "text-[#29233d]",

    explanationPanel: isDarkTheme
      ? "border-violet-400/20 bg-violet-500/10"
      : "border-violet-100 bg-violet-50/70",

    explanationHeading: isDarkTheme
      ? "text-violet-300"
      : "text-violet-800",

    explanationText: isDarkTheme
      ? "text-slate-300"
      : "text-[#514768]",

    safetyPanel: isDarkTheme
      ? "border-amber-400/20 bg-amber-500/10"
      : "border-amber-200 bg-amber-50/70",

    safetyHeading: isDarkTheme
      ? "text-amber-300"
      : "text-amber-900",

    safetyText: isDarkTheme
      ? "text-amber-100"
      : "text-amber-950",

    feedbackPanel: isDarkTheme
      ? "border-white/10 bg-white/[0.03]"
      : "border-[#e8e3f4] bg-white",

    feedbackHeading: isDarkTheme
      ? "text-white"
      : "text-[#29233d]",

    feedbackText: isDarkTheme
      ? "text-slate-300"
      : "text-[#686179]",

    checkpointQuestion: isDarkTheme
      ? "text-slate-200"
      : "text-[#302a43]",

    checkpointOption: isDarkTheme
      ? "border-white/10 bg-white/[0.02] text-slate-300 hover:border-violet-400/40"
      : "border-[#eeeaf5] bg-[#fcfbfe] text-[#514a65] hover:border-violet-200",

    correctOption: isDarkTheme
      ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
      : "border-emerald-300 bg-emerald-50 text-emerald-900",

    incorrectOption: isDarkTheme
      ? "border-amber-400/40 bg-amber-500/10 text-amber-200"
      : "border-amber-300 bg-amber-50 text-amber-900",

    successPanel: isDarkTheme
      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
      : "border-emerald-200 bg-emerald-50 text-emerald-800",

    warningPanel: isDarkTheme
      ? "border-amber-500/20 bg-amber-500/10 text-amber-200"
      : "border-amber-200 bg-amber-50 text-amber-900",
  };

  const steps = useMemo(() => {
    if (!reaction) return [];

    if (reaction.steps?.length) {
      return reaction.steps;
    }

    return [
      `Diyaari ${reaction.chemical_a} oo geli weelka koowaad.`,
      `Diyaari ${reaction.chemical_b} oo geli weelka labaad.`,
      `La soco falgalka kiimikaad: ${reaction.equation}`,
      "Falanqee products-ka iyo isbeddellada muuqda.",
    ];
  }, [reaction]);

  useEffect(() => {
    setCurrentStep(0);
    setCheckedSteps([]);
    setSelectedAnswer(null);
  }, [reaction?.equation, reaction?.reaction_name]);

  const progressPct =
    steps.length > 0
      ? Math.round((checkedSteps.length / steps.length) * 100)
      : 0;

  function toggleStepComplete(index: number) {
    setCheckedSteps((previous) =>
      previous.includes(index)
        ? previous.filter((item) => item !== index)
        : [...previous, index]
    );
  }

  function goNext() {
    if (currentStep >= steps.length - 1) return;

    setCheckedSteps((previous) =>
      previous.includes(currentStep)
        ? previous
        : [...previous, currentStep]
    );

    setCurrentStep((previous) =>
      Math.min(previous + 1, steps.length - 1)
    );
  }

  function resetProtocol() {
    setCurrentStep(0);
    setCheckedSteps([]);
    setSelectedAnswer(null);
  }

  const checkpointChoices = reaction
    ? [
        {
          id: "effect",
          label: `Saameyn: ${reaction.visual_effect.replaceAll("_", " ")}`,
        },
        {
          id: "none",
          label: "Wax falgal ah ma dhicin",
        },
        {
          id: "cooling",
          label: "Heerkulku wuu yaraaday",
        },
      ]
    : [];

  return (
    <section className="space-y-5">
      {/* Reaction simulator */}
      <TubeSimulationCanvas
        reaction={reaction}
        isLoading={isLoading}
        onRunMix={onMixReaction}
      />

      {/* Loading state */}
      {isLoading && (
        <div
          className={`flex items-center gap-3 rounded-2xl border p-4 ${
            isDarkTheme
              ? "border-violet-400/20 bg-violet-500/10"
              : "border-violet-200 bg-violet-50"
          }`}
        >
          <div
            className={`h-9 w-9 animate-pulse rounded-xl ${
              isDarkTheme ? "bg-violet-500/30" : "bg-violet-200"
            }`}
          />

          <div>
            <p
              className={`text-xs font-bold ${
                isDarkTheme ? "text-violet-200" : "text-violet-900"
              }`}
            >
              Chemistry engine is working
            </p>

            <p
              className={`mt-1 text-[11px] ${
                isDarkTheme ? "text-violet-300" : "text-violet-700"
              }`}
            >
              Falanqaynta reactants-ka iyo diyaarinta natiijada...
            </p>
          </div>
        </div>
      )}

      {/* No reaction yet */}
      {!reaction && !isLoading && (
        <div
          className={`rounded-2xl border border-dashed p-8 text-center ${
            isDarkTheme
              ? "border-white/15 bg-[#151126]"
              : "border-[#ddd6f1] bg-white"
          }`}
        >
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
              theme.violetSoft
            }`}
          >
            <FlaskConical className="h-7 w-7 text-violet-500" />
          </div>

          <h3 className={`mt-4 text-sm font-bold ${theme.heading}`}>
            Your laboratory is ready
          </h3>

          <p
            className={`mx-auto mt-2 max-w-sm text-xs leading-relaxed ${theme.muted}`}
          >
            Dooro maaddooyinka aad rabto inaad isku darto ama
            isticmaal AI Agent-ka si aad u bilowdo experiment.
          </p>
        </div>
      )}

      {/* Reaction results */}
      {reaction && (
        <>
          {/* Result header */}
          <div className={`overflow-hidden rounded-3xl border ${theme.panel}`}>
            <div className="flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="min-w-0 flex-1">
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 ${
                    isDarkTheme
                      ? "border-violet-400/20 bg-violet-500/10"
                      : "border-violet-200 bg-violet-50"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-violet-500" />

                  <span className="text-[10px] font-bold text-violet-500">
                    SIMULATION RESULT
                  </span>
                </div>

                <h2
                  className={`mt-3 text-xl font-bold tracking-tight ${theme.heading}`}
                >
                  {reaction.reaction_name}
                </h2>

                <p
                  className={`mt-2 break-words font-mono text-sm ${
                    isDarkTheme ? "text-violet-300" : "text-[#655c80]"
                  }`}
                >
                  {reaction.equation}
                </p>
              </div>

              <div
                className={`flex items-center gap-3 rounded-2xl border p-3 ${
                  isDarkTheme
                    ? "border-white/10 bg-white/[0.03]"
                    : "border-[#eeeaf7] bg-[#faf9fd]"
                }`}
              >
                <span
                  className="h-9 w-9 rounded-xl border border-black/10 shadow-inner"
                  style={{
                    backgroundColor:
                      reaction.liquid_color_hex || "#8b5cf6",
                  }}
                />

                <div>
                  <p
                    className={`text-[10px] font-bold uppercase ${theme.resultMeta}`}
                  >
                    Visual effect
                  </p>

                  <p className={`mt-1 text-xs font-bold capitalize ${theme.resultValue}`}>
                    {reaction.visual_effect.replaceAll("_", " ")}
                  </p>

                  <p className={`mt-1 text-[10px] ${theme.resultMeta}`}>
                    Intensity {reaction.intensity}/5
                  </p>
                </div>
              </div>
            </div>

            {/* Reactants */}
            <div className={`grid grid-cols-2 border-t ${theme.divider}`}>
              <div className={`border-r p-4 ${theme.divider}`}>
                <p
                  className={`text-[9px] font-bold uppercase tracking-wider ${theme.reactantLabel}`}
                >
                  Reactant A
                </p>

                <p className={`mt-1 text-xs font-semibold ${theme.reactantValue}`}>
                  {reaction.chemical_a}
                </p>
              </div>

              <div className="p-4">
                <p
                  className={`text-[9px] font-bold uppercase tracking-wider ${theme.reactantLabel}`}
                >
                  Reactant B
                </p>

                <p className={`mt-1 text-xs font-semibold ${theme.reactantValue}`}>
                  {reaction.chemical_b}
                </p>
              </div>
            </div>
          </div>

          {/* Protocol */}
          <div className={`rounded-3xl border p-5 ${theme.panel}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${theme.violetSoft}`}
                >
                  <FlaskConical className="h-4 w-4 text-violet-500" />
                </div>

                <div>
                  <h3 className={`text-sm font-bold ${theme.heading}`}>
                    Laboratory Protocol
                  </h3>

                  <p className={`mt-0.5 text-[10px] ${theme.muted}`}>
                    Follow the experiment step by step
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={resetProtocol}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[10px] font-semibold transition ${theme.resetButton}`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            {/* Progress */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <span className={`text-[10px] font-semibold ${theme.muted}`}>
                  {checkedSteps.length} of {steps.length} completed
                </span>

                <span className="text-[10px] font-bold text-violet-500">
                  {progressPct}%
                </span>
              </div>

              <div className={`h-2 overflow-hidden rounded-full ${theme.progressTrack}`}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-400 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Steps */}
            <div className="mt-5 space-y-2.5">
              {steps.map((stepText, index) => {
                const isActive = index === currentStep;
                const isDone = checkedSteps.includes(index);

                return (
                  <div
                    key={`${index}-${stepText}`}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 transition ${
                      isActive
                        ? theme.activeStep
                        : isDone
                          ? theme.completedStep
                          : theme.inactiveStep
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleStepComplete(index)}
                      aria-label={`Toggle step ${index + 1}`}
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                        isDone
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : isActive
                            ? "border-violet-400 text-violet-500"
                            : theme.stepNumber
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <span className="text-[10px] font-bold">
                          {index + 1}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setCurrentStep(index)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p
                        className={`text-xs leading-relaxed ${
                          isDone
                            ? theme.completedStepText
                            : isActive
                              ? `font-semibold ${theme.activeStepText}`
                              : theme.inactiveStepText
                        }`}
                      >
                        {stepText}
                      </p>

                      {isActive && (
                        <span className="mt-2 inline-block text-[9px] font-bold uppercase tracking-wider text-violet-500">
                          Current step
                        </span>
                      )}
                    </button>

                    {isDone && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Navigation */}
            <div className={`mt-5 flex items-center justify-between gap-2 border-t pt-4 ${theme.divider}`}>
              <button
                type="button"
                disabled={currentStep === 0}
                onClick={() =>
                  setCurrentStep((previous) =>
                    Math.max(0, previous - 1)
                  )
                }
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2.5 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${theme.previousButton}`}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <span className={`text-[10px] ${theme.subtle}`}>
                {currentStep + 1} / {steps.length}
              </span>

              <button
                type="button"
                disabled={currentStep >= steps.length - 1}
                onClick={goNext}
                className="inline-flex items-center gap-1 rounded-xl bg-violet-600 px-4 py-2.5 text-[10px] font-bold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next Step
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {steps.length > 0 &&
              checkedSteps.length === steps.length && (
                <div className={`mt-4 flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${theme.successPanel}`}>
                  <CheckCircle2 className="h-4 w-4" />
                  Experiment protocol completed.
                </div>
              )}
          </div>

          {/* Explanation and Safety */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className={`rounded-2xl border p-4 ${theme.explanationPanel}`}>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-500" />

                <h4 className={`text-[11px] font-bold uppercase tracking-wider ${theme.explanationHeading}`}>
                  Reaction Explanation
                </h4>
              </div>

              <p className={`mt-2 text-xs leading-relaxed ${theme.explanationText}`}>
                {reaction.explanation}
              </p>
            </div>

            <div className={`rounded-2xl border p-4 ${theme.safetyPanel}`}>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />

                <h4 className={`text-[11px] font-bold uppercase tracking-wider ${theme.safetyHeading}`}>
                  Safety Information
                </h4>
              </div>

              <p className={`mt-2 text-xs leading-relaxed ${theme.safetyText}`}>
                {reaction.safety_note}
              </p>
            </div>
          </div>

          {/* Student feedback */}
          {reaction.student_feedback && (
            <div className={`rounded-2xl border p-4 ${theme.feedbackPanel}`}>
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-violet-500" />

                <h4 className={`text-xs font-bold ${theme.feedbackHeading}`}>
                  Learning Feedback
                </h4>
              </div>

              <p className={`mt-2 text-xs leading-relaxed ${theme.feedbackText}`}>
                {reaction.student_feedback}
              </p>
            </div>
          )}

          {/* Knowledge checkpoint */}
          <div className={`rounded-3xl border p-5 ${theme.panel}`}>
            <div className="flex items-center gap-2">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  isDarkTheme ? "bg-amber-500/10" : "bg-amber-50"
                }`}
              >
                <Target className="h-4 w-4 text-amber-500" />
              </div>

              <div>
                <h3 className={`text-sm font-bold ${theme.heading}`}>
                  Knowledge Checkpoint
                </h3>

                <p className={`mt-0.5 text-[10px] ${theme.muted}`}>
                  Test your understanding of this reaction
                </p>
              </div>
            </div>

            <p className={`mt-4 text-xs font-semibold leading-relaxed ${theme.checkpointQuestion}`}>
              Maxaad filaysaa inaad ku aragto reaction-ka?
            </p>

            <div className="mt-3 space-y-2">
              {checkpointChoices.map((choice) => {
                const active = selectedAnswer === choice.id;
                const correct = choice.id === "effect";

                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => setSelectedAnswer(choice.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left text-xs transition ${
                      active
                        ? correct
                          ? theme.correctOption
                          : theme.incorrectOption
                        : theme.checkpointOption
                    }`}
                  >
                    <span>{choice.label}</span>

                    {active && (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedAnswer && (
              <div
                className={`mt-4 rounded-xl border p-3 text-xs leading-relaxed ${
                  selectedAnswer === "effect"
                    ? theme.successPanel
                    : theme.warningPanel
                }`}
              >
                <p className="font-bold">
                  {selectedAnswer === "effect"
                    ? "Correct answer!"
                    : "Try again!"}
                </p>

                <p className="mt-1">
                  {reaction.explanation}
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
