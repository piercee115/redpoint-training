"use client";

import { useSyncExternalStore, useEffect, useRef } from "react";
import { useSession } from "@/lib/auth-client";

export interface QuizScoreRecord {
  passed: boolean;
  score: number;
  total: number;
  completedAt: string;
}

export interface ProgressState {
  completed: string[]; // slugs
  favorites: string[]; // slugs
  quizScores?: Record<string, QuizScoreRecord>; // slug -> score record
}

const STORAGE_PREFIX = "redpoint_training_progress_v2_";

const defaultProgress: ProgressState = {
  completed: [],
  favorites: [],
  quizScores: {},
};

let currentUserId = "guest";
let cachedRawString: string | null = null;
let cachedSnapshot: ProgressState = defaultProgress;

function getStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId || "guest"}`;
}

function readClientSnapshot(userId: string = currentUserId): ProgressState {
  if (typeof window === "undefined") return defaultProgress;

  try {
    const key = getStorageKey(userId);
    const raw = localStorage.getItem(key);
    if (raw === cachedRawString) {
      return cachedSnapshot;
    }

    cachedRawString = raw;
    if (!raw) {
      cachedSnapshot = defaultProgress;
      return cachedSnapshot;
    }

    const parsed = JSON.parse(raw);
    cachedSnapshot = {
      completed: Array.isArray(parsed?.completed) ? parsed.completed : [],
      favorites: Array.isArray(parsed?.favorites) ? parsed.favorites : [],
      quizScores:
        typeof parsed?.quizScores === "object" && parsed?.quizScores !== null
          ? parsed.quizScores
          : {},
    };
    return cachedSnapshot;
  } catch {
    cachedSnapshot = defaultProgress;
    return cachedSnapshot;
  }
}

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};

  window.addEventListener("storage", callback);
  window.addEventListener("redpoint_progress_updated", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("redpoint_progress_updated", callback);
  };
}

function getClientSnapshot(): ProgressState {
  return readClientSnapshot(currentUserId);
}

function getServerSnapshot(): ProgressState {
  return defaultProgress;
}

export interface QuizAttemptTelemetry {
  moduleTitle?: string;
  category?: string;
  readTime?: string;
  timeSpentSeconds?: number;
}

export function saveStoredProgress(
  progress: ProgressState,
  userId: string = currentUserId,
  completionEvent?: {
    moduleSlug: string;
    moduleTitle?: string;
    category?: string;
    readTime?: string;
    timeSpentSeconds?: number;
    score: number;
    total: number;
    passed: boolean;
  }
) {
  if (typeof window === "undefined") return;
  try {
    const key = getStorageKey(userId);
    const raw = JSON.stringify(progress);
    localStorage.setItem(key, raw);
    cachedRawString = raw;
    cachedSnapshot = progress;
    window.dispatchEvent(new Event("redpoint_progress_updated"));

    // Sync to backend DB if authenticated user
    if (userId && userId !== "guest") {
      fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...progress,
          completionEvent,
        }),
      }).catch((err) => console.error("Failed to sync progress to server:", err));
    }
  } catch {}
}

export function useTrainingProgress(
  availableCount: number = 65,
  accessibleSlugs?: string[]
) {
  const { data: session } = useSession();
  const userId = session?.user?.id || "guest";
  const prevUserIdRef = useRef<string>(currentUserId);

  // Switch active user namespace if user logged in or logged out
  if (currentUserId !== userId) {
    currentUserId = userId;
    cachedRawString = null;
    cachedSnapshot = readClientSnapshot(userId);
  }

  const progress = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  // Sync from server on login
  useEffect(() => {
    if (session?.user?.id && session.user.id !== prevUserIdRef.current) {
      prevUserIdRef.current = session.user.id;
      currentUserId = session.user.id;

      fetch("/api/progress")
        .then((res) => res.json())
        .then((serverData) => {
          // Strictly load the authenticated user's server progress
          const serverProgress: ProgressState = {
            completed: Array.isArray(serverData?.completed) ? serverData.completed : [],
            favorites: Array.isArray(serverData?.favorites) ? serverData.favorites : [],
            quizScores:
              typeof serverData?.quizScores === "object" && serverData?.quizScores !== null
                ? serverData.quizScores
                : {},
          };
          cachedRawString = JSON.stringify(serverProgress);
          cachedSnapshot = serverProgress;
          try {
            localStorage.setItem(getStorageKey(session.user.id), cachedRawString);
            window.dispatchEvent(new Event("redpoint_progress_updated"));
          } catch {}
        })
        .catch(() => {});
    } else if (!session?.user?.id && prevUserIdRef.current !== "guest") {
      // User signed out, reset to guest
      prevUserIdRef.current = "guest";
      currentUserId = "guest";
      cachedRawString = null;
      cachedSnapshot = readClientSnapshot("guest");
      window.dispatchEvent(new Event("redpoint_progress_updated"));
    }
  }, [session?.user?.id]);

  const toggleCompleted = (slug: string) => {
    const isComp = progress.completed.includes(slug);
    const quizPassed = Boolean(progress.quizScores?.[slug]?.passed);
    if (!isComp && !quizPassed) {
      return false;
    }
    const newCompleted = isComp
      ? progress.completed.filter((s) => s !== slug)
      : [...progress.completed, slug];
    const newProgress = { ...progress, completed: newCompleted };
    saveStoredProgress(newProgress, userId);
    return !isComp;
  };

  const toggleFavorite = (slug: string) => {
    const isFav = progress.favorites.includes(slug);
    const newFavs = isFav
      ? progress.favorites.filter((s) => s !== slug)
      : [...progress.favorites, slug];
    const newProgress = { ...progress, favorites: newFavs };
    saveStoredProgress(newProgress, userId);
    return !isFav;
  };

  const recordQuizResult = (
    slug: string,
    score: number,
    total: number,
    telemetry?: QuizAttemptTelemetry
  ) => {
    const passed = score === total || score / total >= 0.5;
    const currentScores = progress.quizScores || {};
    const newScores = {
      ...currentScores,
      [slug]: {
        passed,
        score,
        total,
        completedAt: new Date().toISOString(),
      },
    };

    // If passed quiz, ensure module is marked completed; if failed on retake, remove from completed
    let newCompleted = progress.completed;
    if (passed && !progress.completed.includes(slug)) {
      newCompleted = [...progress.completed, slug];
    } else if (!passed && progress.completed.includes(slug)) {
      newCompleted = progress.completed.filter((s) => s !== slug);
    }

    const newProgress = {
      ...progress,
      completed: newCompleted,
      quizScores: newScores,
    };
    saveStoredProgress(newProgress, userId, {
      moduleSlug: slug,
      moduleTitle: telemetry?.moduleTitle,
      category: telemetry?.category,
      readTime: telemetry?.readTime,
      timeSpentSeconds: telemetry?.timeSpentSeconds,
      score,
      total,
      passed,
    });

    if (passed) {
      triggerConfetti();
    }

    return passed;
  };

  const isCompleted = (slug: string) => {
    return Boolean(progress.completed.includes(slug) && progress.quizScores?.[slug]?.passed);
  };
  const isFavorite = (slug: string) => progress.favorites.includes(slug);
  const getQuizRecord = (slug: string) => progress.quizScores?.[slug];

  // Level computation (only quizzes passed / verified completions in accessible scope count)
  const verifiedCompleted = progress.completed.filter(
    (s) => progress.quizScores?.[s]?.passed && (!accessibleSlugs || accessibleSlugs.includes(s))
  );
  const completedCount = verifiedCompleted.length;
  const targetTotal = Math.max(1, availableCount || 65);
  const quizzesPassedCount = Object.entries(progress.quizScores || {}).filter(
    ([slug, q]) => q.passed && (!accessibleSlugs || accessibleSlugs.includes(slug))
  ).length;
  const totalPercent = Math.min(100, Math.round((completedCount / targetTotal) * 100));

  // Dynamic tier thresholds scaled proportionally to available modules
  const t2 = Math.max(1, Math.round(targetTotal * (4 / 65)));
  const t3 = Math.max(t2 + 1, Math.round(targetTotal * (10 / 65)));
  const t4 = Math.max(t3 + 1, Math.round(targetTotal * (18 / 65)));
  const t5 = Math.max(t4 + 1, Math.round(targetTotal * (30 / 65)));

  let levelName = "Gym Trainee";
  let levelNumber = 1;
  let nextThreshold = t2;
  let prevThreshold = 0;
  let badgeColor = "text-zinc-400 bg-zinc-800 border-zinc-700";

  if (completedCount >= t5) {
    levelName = "Redpoint Master";
    levelNumber = 5;
    nextThreshold = targetTotal;
    prevThreshold = t5;
    badgeColor = "text-amber-300 bg-amber-950/80 border-amber-600/80";
  } else if (completedCount >= t4) {
    levelName = "Shift Supervisor";
    levelNumber = 4;
    nextThreshold = t5;
    prevThreshold = t4;
    badgeColor = "text-violet-300 bg-violet-950/80 border-violet-600/80";
  } else if (completedCount >= t3) {
    levelName = "Lead Specialist";
    levelNumber = 3;
    nextThreshold = t4;
    prevThreshold = t3;
    badgeColor = "text-blue-300 bg-blue-950/80 border-blue-600/80";
  } else if (completedCount >= t2) {
    levelName = "Front Desk Regular";
    levelNumber = 2;
    nextThreshold = t3;
    prevThreshold = t2;
    badgeColor = "text-emerald-300 bg-emerald-950/80 border-emerald-600/80";
  }

  const levelProgressPercent =
    completedCount >= t5
      ? (targetTotal > t5 ? Math.min(100, Math.round(((completedCount - t5) / (targetTotal - t5)) * 100)) : 100)
      : (nextThreshold > prevThreshold ? Math.min(100, Math.round(((completedCount - prevThreshold) / (nextThreshold - prevThreshold)) * 100)) : 100);

  return {
    isLoaded: typeof window !== "undefined",
    userId,
    completed: progress.completed,
    favorites: progress.favorites,
    quizScores: progress.quizScores || {},
    toggleCompleted,
    toggleFavorite,
    recordQuizResult,
    isCompleted,
    isFavorite,
    getQuizRecord,
    stats: {
      completedCount,
      availableCount: targetTotal,
      totalPercent,
      quizzesPassedCount,
      favoritesCount: progress.favorites.length,
      levelName,
      levelNumber,
      nextThreshold,
      levelProgressPercent,
      badgeColor,
    },
  };
}

// Lightweight celebration confetti effect
export function triggerConfetti() {
  if (typeof window === "undefined") return;

  const canvas = document.createElement("canvas");
  canvas.style.position = "fixed";
  canvas.style.top = "0";
  canvas.style.left = "0";
  canvas.style.width = "100vw";
  canvas.style.height = "100vh";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "9999";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const pieces: {
    x: number;
    y: number;
    size: number;
    color: string;
    speedX: number;
    speedY: number;
    rotation: number;
    rotSpeed: number;
  }[] = [];

  const colors = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#fbbf24"];

  for (let i = 0; i < 70; i++) {
    pieces.push({
      x: canvas.width / 2 + (Math.random() * 200 - 100),
      y: canvas.height * 0.4,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      speedX: (Math.random() - 0.5) * 14,
      speedY: -(Math.random() * 12 + 6),
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 10,
    });
  }

  let animationFrame: number;
  let opacity = 1;

  function render() {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let alive = false;
    for (const p of pieces) {
      p.x += p.speedX;
      p.y += p.speedY;
      p.speedY += 0.4;
      p.rotation += p.rotSpeed;

      if (p.y < canvas.height + 50) {
        alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = opacity;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
    }

    if (alive && opacity > 0.05) {
      opacity -= 0.007;
      animationFrame = requestAnimationFrame(render);
    } else {
      cancelAnimationFrame(animationFrame);
      if (document.body.contains(canvas)) {
        document.body.removeChild(canvas);
      }
    }
  }

  animationFrame = requestAnimationFrame(render);
}
