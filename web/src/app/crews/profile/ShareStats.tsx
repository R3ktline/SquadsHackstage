"use client";
import { useRef, useState } from "react";
import { Icon } from "../ui";

// "Distribuie statisticile": a preview of your stats as an Instagram story image (story/route.tsx), with a download button.
export default function ShareStats() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [src, setSrc] = useState<string>();
  return (
    <>
      <button type="button" className="btn-outline mt-3"
        onClick={() => { setSrc(`/crews/profile/story?t=${Date.now()}`); dialog.current?.showModal(); }}>
        <Icon name="send" className="size-4" />Distribuie statisticile
      </button>
      <dialog ref={dialog} className="m-auto w-[340px] max-w-[92vw] rounded-2xl border border-[#333] bg-card p-4 text-white backdrop:bg-black/70">
        {/* t= skips the browser cache, so the preview has today's numbers. */}
        {src && <img src={src} alt="Statisticile tale, ca imagine de story" className="aspect-[9/16] w-full rounded-xl bg-black" />}
        <a href={src} download="statistici.png" className="btn mt-3"><Icon name="arrow" className="size-4 rotate-90" />Descarcă imaginea</a>
        <button type="button" className="btn-outline mt-2.5" onClick={() => dialog.current?.close()}>Închide</button>
      </dialog>
    </>
  );
}
