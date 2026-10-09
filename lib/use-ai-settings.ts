"use client";

import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY_DISABLED = "redpoint_ai_disabled";
const STORAGE_KEY_ACCEPTED = "redpoint_ai_disclaimer_accepted";
const EVENT_NAME = "redpoint_ai_settings_changed";

export function useAiSettings() {
  const [isAiDisabled, setIsAiDisabled] = useState(false);
  const [isDisclaimerAccepted, setIsDisclaimerAccepted] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const readSettings = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const disabled = localStorage.getItem(STORAGE_KEY_DISABLED) === "true";
      const accepted = localStorage.getItem(STORAGE_KEY_ACCEPTED) === "true";
      setIsAiDisabled(disabled);
      setIsDisclaimerAccepted(accepted);
      setIsLoaded(true);
    } catch {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    readSettings();
    const handleUpdate = () => readSettings();
    window.addEventListener(EVENT_NAME, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener(EVENT_NAME, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [readSettings]);

  const setAiDisabled = useCallback((disabled: boolean) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(STORAGE_KEY_DISABLED, disabled ? "true" : "false");
      setIsAiDisabled(disabled);
      window.dispatchEvent(new Event(EVENT_NAME));
    } catch (err) {
      console.error("Failed to save AI disabled state:", err);
    }
  }, []);

  const acceptDisclaimer = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(STORAGE_KEY_ACCEPTED, "true");
      setIsDisclaimerAccepted(true);
      window.dispatchEvent(new Event(EVENT_NAME));
    } catch (err) {
      console.error("Failed to save disclaimer acceptance:", err);
    }
  }, []);

  const enableAi = useCallback(() => {
    setAiDisabled(false);
  }, [setAiDisabled]);

  const disableAi = useCallback(() => {
    setAiDisabled(true);
  }, [setAiDisabled]);

  return {
    isLoaded,
    isAiDisabled,
    isDisclaimerAccepted,
    acceptDisclaimer,
    enableAi,
    disableAi,
    setAiDisabled,
  };
}
