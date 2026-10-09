"use client";

import React, { createContext, useContext, useState } from "react";
import { LoginModal } from "./login-modal";

interface AuthModalContextType {
  openLoginModal: (mode?: "signin" | "signup") => void;
  closeLoginModal: () => void;
  isLoginModalOpen: boolean;
}

const AuthModalContext = createContext<AuthModalContextType | undefined>(undefined);

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  const openLoginModal = (initialMode: "signin" | "signup" = "signin") => {
    setMode(initialMode);
    setIsOpen(true);
  };

  const closeLoginModal = () => {
    setIsOpen(false);
  };

  return (
    <AuthModalContext.Provider
      value={{
        openLoginModal,
        closeLoginModal,
        isLoginModalOpen: isOpen,
      }}
    >
      {children}
      <LoginModal isOpen={isOpen} onClose={closeLoginModal} initialMode={mode} />
    </AuthModalContext.Provider>
  );
}

export function useLoginModal() {
  const context = useContext(AuthModalContext);
  if (!context) {
    throw new Error("useLoginModal must be used within an AuthModalProvider");
  }
  return context;
}
