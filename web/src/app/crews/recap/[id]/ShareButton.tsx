"use client";
import { useState } from "react";
import { Icon } from "../../ui";

// Phone share sheet (Instagram, WhatsApp…) with a link to Crews; copies the text where sharing isn't supported.
export default function ShareButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button className="btn" onClick={() => {
      const url = `${location.origin}/crews`;
      if (navigator.share) navigator.share({ text, url }).catch(() => {});
      else navigator.clipboard.writeText(`${text} ${url}`).then(() => setCopied(true));
    }}>
      <Icon name="send" className="size-4" />{copied ? "Copiat, pune-l în story" : "Distribuie recap-ul"}
    </button>
  );
}
