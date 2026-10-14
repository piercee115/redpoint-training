"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { getRandomQuizQuestions, QuizQuestion } from "@/lib/quizzes";
import { useTrainingProgress } from "@/lib/progress";
import { useSession } from "@/lib/auth-client";
import { useLoginModal } from "./auth-modal-provider";
import {
  HelpCircle,
  CheckCircle2,
  XCircle,
  Award,
  RotateCcw,
  User,
  ArrowRight,
  LogIn,
} from "lucide-react";

interface ModuleQuizProps {
  slug: string;
  title: string;
  category: string;
  content: string;
  readTime?: string;
}

export function ModuleQuiz({ slug, title, category, content, readTime }: ModuleQuizProps) {
  const [mounted, setMounted] = useState(false);
  const { recordQuizResult, getQuizRecord } = useTrainingProgress();
  const { data: session } = useSession();
  const { openLoginModal } = useLoginModal();
  const user = session?.user;

  const existingRecord = getQuizRecord(slug);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(Boolean(existingRecord?.passed));
  const [score, setScore] = useState<number>(existingRecord?.score ?? 0);
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    setMounted(true);
  }, []);

  // Initialize fresh randomized questions & shuffled options for this attempt
  useEffect(() => {
    setQuestions(getRandomQuizQuestions(slug, title, category, content, 2));
    setSelectedAnswers({});
    setIsSubmitted(Boolean(existingRecord?.passed));
    setScore(existingRecord?.score ?? 0);
    startTimeRef.current = Date.now();
  }, [slug, title, category, content]);

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (isSubmitted) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  };

  const handleSubmit = () => {
    let correctCount = 0;
    questions.forEach((q) => {
      const selected = selectedAnswers[q.id];
      if (selected !== undefined && q.options[selected]?.isCorrect) {
        correctCount++;
      }
    });

    const timeSpentSeconds = Math.max(5, Math.round((Date.now() - startTimeRef.current) / 1000));
    setScore(correctCount);
    setIsSubmitted(true);
    recordQuizResult(slug, correctCount, questions.length, {
      moduleTitle: title,
      category,
      readTime,
      timeSpentSeconds,
    });
  };

  const handleRetake = () => {
    // Generate a fresh permutation of questions and shuffled answer options
    setQuestions(getRandomQuizQuestions(slug, title, category, content, 2));
    setSelectedAnswers({});
    setIsSubmitted(false);
    startTimeRef.current = Date.now();
  };

  const allAnswered = questions.length > 0 && questions.every((q) => selectedAnswers[q.id] !== undefined);
  const passed = isSubmitted && questions.length > 0 && (score === questions.length || score / questions.length >= 0.5);

  return (
    <div
      id="module-quiz"
      className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-6 md:p-8 space-y-6 shadow-sm dark:shadow-xl dark:shadow-black/40 relative overflow-hidden scroll-mt-20"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-850 pb-5 relative">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500/20 to-red-500/20 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 shadow-xs">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base md:text-lg font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
                SOP Knowledge Check
              </h3>
              {passed && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Verify operational procedure understanding ({questions.length} {questions.length === 1 ? "question" : "questions"}).
            </p>
          </div>
        </div>

        {/* User profile connection badge */}
        {mounted && user ? (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-600 dark:text-zinc-400">
            <div className="w-4 h-4 rounded-full bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center text-[8px] font-bold text-white uppercase">
              {user.name?.charAt(0) || "U"}
            </div>
            <span className="truncate max-w-[120px] font-medium text-zinc-800 dark:text-zinc-300">
              {user.name || user.email}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => openLoginModal("signin")}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 border border-amber-200 dark:border-amber-500/30 rounded-xl text-amber-800 dark:text-amber-300 hover:text-amber-900 dark:hover:text-white text-xs font-bold transition cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign in to save</span>
          </button>
        )}
      </div>

      {/* Results banner if submitted */}
      {isSubmitted && (
        <div
          className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-300 relative ${
            passed
              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300"
              : "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-300"
          }`}
        >
          <div className="flex items-center gap-3">
            {passed ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <HelpCircle className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" />
            )}
            <div>
              <div className="text-sm font-bold">
                {passed ? "SOP Mastery Verified!" : "Review and Try Again"}
              </div>
              <div className="text-xs text-zinc-600 dark:text-zinc-400">
                You scored {score} of {questions.length} correct (
                {Math.round((score / questions.length) * 100)}%).
                {passed
                  ? " This module has been credited to your training progress!"
                  : " Review the explanations below to reinforce the procedure."}
              </div>
            </div>
          </div>

          <button
            onClick={handleRetake}
            className="self-start sm:self-auto px-3 py-1.5 bg-white hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 active:scale-95 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-semibold rounded-lg transition-all duration-150 flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retake Quiz</span>
          </button>
        </div>
      )}

      {/* Question Cards */}
      <div className="space-y-6 relative">
        {questions.map((q, qIndex) => {
          const selectedIdx = selectedAnswers[q.id];

          return (
            <div
              key={q.id}
              className="bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-850 rounded-xl p-5 space-y-4 transition-colors shadow-xs"
            >
              {/* Scenario Context */}
              {q.scenario && (
                <div className="text-xs text-amber-800 dark:text-amber-300/95 bg-amber-100/70 dark:bg-amber-500/10 border-l-2 border-amber-500 pl-3 py-1.5 rounded-r-lg font-medium animate-in fade-in duration-200">
                  {q.scenario}
                </div>
              )}

              {/* Question title */}
              <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-start gap-2.5">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-bold shrink-0 mt-0.5">
                  {qIndex + 1}
                </span>
                <span>{q.question}</span>
              </div>

              {/* Options */}
              <div className="space-y-2 pt-1">
                {q.options.map((opt, optIndex) => {
                  const isSelected = selectedIdx === optIndex;
                  const showFeedback = isSubmitted;
                  const isCorrect = opt.isCorrect;

                  let optionStyle =
                    "bg-white hover:bg-zinc-100/80 border-zinc-200 hover:border-zinc-300 text-zinc-700 dark:bg-zinc-950/80 dark:hover:bg-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-700 dark:text-zinc-300";

                  if (isSelected && !showFeedback) {
                    optionStyle = "bg-amber-50 border-amber-400 text-amber-900 dark:bg-amber-500/15 dark:border-amber-500/50 dark:text-amber-200 font-medium shadow-xs";
                  } else if (showFeedback) {
                    if (isCorrect) {
                      optionStyle = "bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-700/80 dark:text-emerald-200 font-medium";
                    } else if (isSelected && !isCorrect) {
                      optionStyle = "bg-red-50 border-red-300 text-red-900 dark:bg-red-950/40 dark:border-red-800/80 dark:text-red-300";
                    } else {
                      optionStyle = "bg-zinc-50 border-zinc-200 text-zinc-400 opacity-60 dark:bg-zinc-950/40 dark:border-zinc-900 dark:text-zinc-500";
                    }
                  }

                  return (
                    <button
                      key={optIndex}
                      disabled={isSubmitted}
                      onClick={() => handleSelectOption(q.id, optIndex)}
                      className={`w-full p-3.5 rounded-xl border text-left text-xs transition-all duration-150 active:scale-[0.99] flex items-start justify-between gap-3 cursor-pointer disabled:cursor-default disabled:active:scale-100 ${optionStyle}`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[10px] shrink-0 mt-0.5 font-mono">
                          {String.fromCharCode(65 + optIndex)}
                        </span>
                        <span className="leading-relaxed">{opt.text}</span>
                      </div>

                      {showFeedback && (
                        <div className="shrink-0 mt-0.5 animate-in zoom-in-75 duration-150">
                          {isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          ) : isSelected ? (
                            <XCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                          ) : null}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Explanation note when submitted */}
              {isSubmitted && selectedIdx !== undefined && (
                <div
                  className={`p-3 rounded-lg text-xs leading-relaxed animate-in fade-in-50 duration-200 ${
                    q.options[selectedIdx]?.isCorrect
                      ? "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/40"
                      : "bg-red-50 dark:bg-red-950/20 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-900/40"
                  }`}
                >
                  <span className="font-bold">
                    {q.options[selectedIdx]?.isCorrect ? "Correct: " : "Explanation: "}
                  </span>
                  {q.options[selectedIdx]?.explanation ||
                    q.options.find((o) => o.isCorrect)?.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Action Footer */}
      {!isSubmitted && (
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-zinc-200 dark:border-zinc-850 relative">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {allAnswered
              ? "All questions answered. Click submit to verify understanding."
              : `Answer all ${questions.length} questions to submit.`}
          </p>

          <button
            onClick={handleSubmit}
            disabled={!allAnswered}
            className="px-5 py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 text-white text-xs font-bold rounded-xl transition-all duration-150 cursor-pointer shadow-md shadow-red-950/30 dark:shadow-red-950/50 flex items-center justify-center gap-2 shrink-0 group"
          >
            <span>Submit Verification</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-150" />
          </button>
        </div>
      )}
    </div>
  );
}
