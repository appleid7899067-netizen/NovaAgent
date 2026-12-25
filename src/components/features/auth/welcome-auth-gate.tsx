/* eslint-disable i18next/no-literal-string, shadcn/no-arbitrary-values, shadcn/no-raw-colors */
import { useState, type FormEvent } from "react";

type Props = {
  onAuthenticated: () => void;
  loading?: boolean;
};

type Mode = "login" | "register";

export function WelcomeAuthGate({ onAuthenticated, loading = false }: Props) {
  const [mode, setMode] = useState<Mode>("register");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (mode === "register" && password !== confirmPassword) {
      setError("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
      return;
    }

    setBusy(true);
    try {
      const response = await globalThis.fetch(
        `/api/auth/${mode === "register" ? "register" : "login"}`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ displayName, email, password }),
        },
      );
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "ไม่สามารถดำเนินการได้ กรุณาลองอีกครั้ง");
      }
      onAuthenticated();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "เกิดข้อผิดพลาดในการเชื่อมต่อ",
      );
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 " +
    "text-white outline-none transition focus:border-cyan-300 " +
    "focus:ring-2 focus:ring-cyan-300/20";

  return (
    <main className="panuphan-welcome min-h-dvh w-full overflow-y-auto text-white">
      <div className="panuphan-welcome__backdrop" aria-hidden="true" />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col items-center justify-center gap-8 px-5 py-10 md:flex-row md:gap-12 md:px-10">
        <section className="w-full max-w-xl text-center md:text-left">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-slate-950/55 px-4 py-2 text-xs font-semibold tracking-[0.28em] text-amber-100 backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_14px_#67e8f9]" />
            PANUPHAN GROUP
          </div>
          <h1 className="text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
            PANUPHAN AI
          </h1>
          <p className="mt-3 text-sm font-medium tracking-[0.32em] text-cyan-100 sm:text-base">
            YOUR AI COMPANION
          </p>
          <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-slate-100/85 md:mx-0 md:text-base">
            ผู้ช่วย AI ของคุณ พร้อมเชื่อมต่อโมเดล เครื่องมือ และระบบอัตโนมัติ ในพื้นที่ทำงานเดียว
          </p>
          <div className="mt-7 hidden flex-wrap gap-3 md:flex">
            {[
              "AI Agent",
              "Cloud Platform",
              "Skills & MCP",
              "Automation",
              "Secure & Reliable",
            ].map((item) => (
              <span
                key={item}
                className="rounded-lg border border-cyan-200/20 bg-slate-950/45 px-3 py-2 text-xs text-cyan-50 backdrop-blur"
              >
                {item}
              </span>
            ))}
          </div>
        </section>

        <section className="w-full max-w-md rounded-3xl border border-amber-200/25 bg-slate-950/85 p-6 shadow-[0_25px_90px_rgba(0,0,0,.6)] backdrop-blur-xl sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.25em] text-amber-200">
                WELCOME TO PANUPHAN
              </p>
              <h2 className="mt-2 text-2xl font-bold">
                {mode === "register" ? "สร้างบัญชีสมาชิก" : "เข้าสู่ระบบ"}
              </h2>
            </div>
            <div className="grid h-12 w-12 place-items-center rounded-2xl border border-cyan-300/30 bg-cyan-400/10 text-xl font-black text-cyan-100">
              P
            </div>
          </div>

          {loading ? (
            <div className="rounded-xl bg-white/5 p-4 text-center text-sm text-slate-300">
              กำลังตรวจสอบสถานะบัญชี…
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {mode === "register" && (
                <label className="block text-sm text-slate-200">
                  ชื่อที่แสดง
                  <input
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={80}
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    className={inputClass}
                    placeholder="ชื่อของคุณ"
                  />
                </label>
              )}
              <label className="block text-sm text-slate-200">
                อีเมล
                <input
                  autoComplete="email"
                  type="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className={inputClass}
                  placeholder="name@example.com"
                />
              </label>
              <label className="block text-sm text-slate-200">
                รหัสผ่าน
                <input
                  autoComplete={
                    mode === "register" ? "new-password" : "current-password"
                  }
                  type="password"
                  required
                  minLength={12}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={inputClass}
                  placeholder="อย่างน้อย 12 ตัวอักษร"
                />
              </label>
              {mode === "register" && (
                <label className="block text-sm text-slate-200">
                  ยืนยันรหัสผ่าน
                  <input
                    autoComplete="new-password"
                    type="password"
                    required
                    minLength={12}
                    maxLength={128}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    className={inputClass}
                    placeholder="กรอกรหัสผ่านอีกครั้ง"
                  />
                </label>
              )}
              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200"
                >
                  {error}
                </p>
              )}
              <button
                disabled={busy}
                className="w-full rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 px-4 py-3.5 font-bold text-white shadow-lg shadow-blue-950/50 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200 disabled:cursor-wait disabled:opacity-60"
              >
                {busy
                  ? "กำลังดำเนินการ…"
                  : mode === "register"
                    ? "สมัครสมาชิก"
                    : "เข้าสู่ระบบ"}
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-slate-300">
            {mode === "register" ? "มีบัญชีอยู่แล้ว?" : "ยังไม่มีบัญชี?"}{" "}
            <button
              type="button"
              onClick={() => {
                setError("");
                setMode(mode === "register" ? "login" : "register");
              }}
              className="font-semibold text-cyan-200 underline-offset-4 hover:underline"
            >
              {mode === "register" ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}
            </button>
          </div>
          <p className="mt-5 text-center text-[11px] leading-5 text-slate-400">
            การเชื่อมต่อ Cloud และการใช้งาน AI จะเปิดหลังจากเข้าสู่ระบบสำเร็จเท่านั้น
          </p>
        </section>
      </div>
    </main>
  );
}
