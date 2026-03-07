"use client";

import React from "react";

interface ToastProps {
  message: string;
  type: "success" | "error" | "info";
  visible: boolean;
}

export default function Toast({ message, type, visible }: ToastProps) {
  if (!visible || !message) return null;

  const tone = type === "success"
    ? "bg-emerald-600/90 border-emerald-300 text-white"
    : type === "error"
      ? "bg-red-600/90 border-red-300 text-white"
      : "bg-slate-700/90 border-slate-400 text-white";

  return (
    <div className="fixed bottom-6 left-1/2 z-[500] -translate-x-1/2">
      <div className={`px-4 py-2 text-sm font-bold border shadow-lg backdrop-blur ${tone}`}>
        {message}
      </div>
    </div>
  );
}
