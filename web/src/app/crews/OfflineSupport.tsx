"use client";
import { useEffect } from "react";

// Registers public/sw.js in production so the last-seen crew and meet point open without a connection.
export default function OfflineSupport() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
  }, []);
  return null;
}
