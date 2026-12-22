import type { ReactNode } from "react";

interface PanuphanWelcomeScreenProps {
  onEnter: () => void;
}

function FeatureTag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium tracking-wide text-slate-300">
      {children}
    </span>
  );
}

export function PanuphanWelcomeScreen({ onEnter }: PanuphanWelcomeScreenProps) {
  return (
    <main
      data-testid="panuphan-welcome-screen"
      className="relative flex min-h-full w-full items-center justify-center overflow-hidden rounded-xl bg-[#050817] px-5 py-12 text-white"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-28 -top-24 h-80 w-80 rounded-full bg-violet-600/20 blur-[100px]" />
        <div className="absolute -bottom-36 -right-20 h-96 w-96 rounded-full bg-sky-500/20 blur-[110px]" />
        <div className="absolute inset-0 opacity-[0.09] [background-image:linear-gradient(rgba(148,163,184,0.35)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.35)_1px,transparent_1px)] [background-size:42px_42px]" />
      </div>

      <section className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <div className="mb-7 flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/[0.07] px-4 py-2 text-[11px] font-bold tracking-[0.2em] text-violet-200">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          PANUPHAN AI
          <span className="text-violet-400">/</span>
          CHAOS MODE
        </div>

        <div className="relative mb-8 grid h-28 w-28 place-items-center rounded-[2rem] border border-white/15 bg-gradient-to-br from-violet-500/25 via-indigo-500/20 to-sky-400/20 shadow-[0_0_90px_rgba(99,102,241,0.25)]">
          <div className="absolute inset-2 rounded-[1.5rem] border border-white/10" />
          <span className="bg-gradient-to-br from-white via-violet-100 to-sky-200 bg-clip-text text-6xl font-black tracking-[-0.12em] text-transparent">
            P
          </span>
          <span className="absolute -bottom-3 -right-4 rounded-full border border-fuchsia-200/30 bg-fuchsia-400/15 px-3 py-1 text-xs font-black text-fuchsia-100">
            555+
          </span>
        </div>

        <p className="mb-3 text-sm font-semibold tracking-wide text-sky-300">
          เอ้าาา! บอสมาแล้วเหรอ
        </p>
        <h1 className="max-w-2xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">
          วันนี้จะสร้างโลก
          <span className="mt-1 block bg-gradient-to-r from-violet-300 via-fuchsia-200 to-sky-300 bg-clip-text text-transparent">
            หรือสร้างเรื่องก่อนดี?
          </span>
        </h1>
        <p className="mt-6 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
          สมองออนไลน์ บอทพร้อมป่วน งานยากโยนมาได้เลย
          <br className="hidden sm:block" />
          ถ้าพังขึ้นมา... เราค่อยเรียกประชุมหาคนผิด 555
        </p>

        <button
          type="button"
          data-testid="panuphan-enter-workspace"
          onClick={onEnter}
          className="mt-9 inline-flex min-h-14 items-center justify-center rounded-2xl bg-gradient-to-r from-violet-500 via-indigo-500 to-sky-500 px-8 py-3 text-base font-extrabold text-white shadow-[0_12px_40px_rgba(99,102,241,0.32)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_48px_rgba(99,102,241,0.42)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300"
        >
          กดดิ รอไรอยู่!
          <span aria-hidden="true" className="ml-2 text-lg">
            ↗
          </span>
        </button>

        <p className="mt-4 text-xs text-slate-500">
          คำเตือน: เข้าแล้วอาจได้งานเพิ่มโดยไม่รู้ตัว
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-2">
          <FeatureTag>Agent Core</FeatureTag>
          <FeatureTag>Skills &amp; MCP</FeatureTag>
          <FeatureTag>Multi-Cloud</FeatureTag>
          <FeatureTag>Automation</FeatureTag>
        </div>
      </section>
    </main>
  );
}
