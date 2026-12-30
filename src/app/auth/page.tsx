"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Sparkles, Building2, Video } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { useAuth } from "@/components/AuthProvider";
import { WessalLogo } from "@/components/WessalLogo";
import { MOROCCAN_CITIES, NICHES } from "@/lib/constants";
import { trackSignUp } from "@/lib/analytics";

function AuthContent() {
  const { lang, t } = useLang();
  const { refreshUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const paramMode = searchParams.get("mode");
  const urlToken = searchParams.get("token") || "";
  const initialMode: "login" | "register" | "forgot" | "reset" =
    paramMode === "register"
      ? "register"
      : paramMode === "forgot"
      ? "forgot"
      : paramMode === "reset" && urlToken
      ? "reset"
      : "login";
  const initialRole = searchParams.get("role") === "CREATOR" ? "CREATOR" : "BRAND";

  const [mode, setMode] = useState<"login" | "register" | "forgot" | "reset" | "verify">(initialMode);
  const [role, setRole] = useState<"BRAND" | "CREATOR">(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Casablanca");
  const [niche, setNiche] = useState("E-commerce");
  const [verifyEmail, setVerifyEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    setMode(initialMode);
    if (initialMode === "register") {
      setEmail("");
      setPassword("");
    }
  }, [initialMode]);

  const doLogin = async (loginEmail: string, loginPass: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "EMAIL_NOT_VERIFIED" && data.email) {
          setVerifyEmail(data.email);
          setOtpCode("");
          setMode("verify");
          setInfo(
            lang === "ar"
              ? "حسابك غير مؤكد بعد. أدخل الرمز المرسل لبريدك أو اضغط إعادة الإرسال."
              : "Votre compte n'est pas encore vérifié. Saisissez le code reçu ou renvoyez-le."
          );
          return;
        }
        setError(data.error || "Login failed");
        return;
      }
      await refreshUser();
      router.push(data.user.role === "ADMIN" ? "/admin" : "/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setDevResetUrl("");

    if (mode === "login") {
      await doLogin(email, password);
      return;
    }

    if (mode === "forgot") {
      setLoading(true);
      try {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Request failed");
          return;
        }
        setInfo(
          lang === "ar"
            ? "إذا كان هذا البريد مسجلاً لدينا، فقد تم إنشاء رابط استعادة كلمة المرور (صالح لمدة ساعة)."
            : "Si cet e-mail existe, un lien de réinitialisation a été généré (valable 1 heure)."
        );
        if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === "reset") {
      setLoading(true);
      try {
        const res = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: urlToken, newPassword: password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Reset failed");
          return;
        }
        setInfo(
          lang === "ar"
            ? "تم تحديث كلمة المرور بنجاح! يمكنك تسجيل الدخول الآن."
            : "Mot de passe mis à jour ! Vous pouvez vous connecter."
        );
        setPassword("");
        setMode("login");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === "verify") {
      setLoading(true);
      try {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: verifyEmail || email, code: otpCode }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || (lang === "ar" ? "الرمز غير صحيح أو منتهي الصلاحية" : "Code invalide ou expiré"));
          return;
        }
        const verifiedRole = data.user?.role || role;
        trackSignUp(verifiedRole);
        await refreshUser();
        router.push(verifiedRole === "CREATOR" ? "/dashboard?setup=1" : "/dashboard");
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          phone,
          city,
          companyName,
          niche,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        return;
      }
      if (data.requiresVerification) {
        setVerifyEmail(data.email || email);
        setOtpCode("");
        setResendCooldown(60);
        setMode("verify");
        setInfo(
          data.devOtp
            ? `Dev OTP: ${data.devOtp}`
            : lang === "ar"
            ? `تم إرسال رمز تأكيد من 6 أرقام إلى ${data.email || email}. تحقق من صندوق الوارد (أو الرسائل غير المرغوب فيها Spam).`
            : `Un code de vérification à 6 chiffres a été envoyé à ${data.email || email}. Vérifiez votre boîte de réception (ou Spam).`
        );
        return;
      }
      await refreshUser();
      router.push(role === "CREATOR" ? "/dashboard?setup=1" : "/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setError("");
    const targetEmail = verifyEmail || email;
    const res = await fetch("/api/auth/resend-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Failed to resend code");
      return;
    }
    setResendCooldown(60);
    setInfo(
      data.devOtp
        ? `Dev OTP: ${data.devOtp}`
        : lang === "ar"
        ? `تم إرسال رمز جديد إلى ${targetEmail}.`
        : `Un nouveau code a été envoyé à ${targetEmail}.`
    );
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex justify-center">
            <WessalLogo size="lg" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {mode === "login"
              ? t.auth.loginTitle
              : mode === "register"
              ? t.auth.registerTitle
              : mode === "forgot"
              ? lang === "ar"
                ? "استعادة كلمة المرور"
                : "Mot de passe oublié"
              : mode === "verify"
              ? lang === "ar"
                ? "تأكيد البريد الإلكتروني"
                : "Vérification de l'e-mail"
              : lang === "ar"
              ? "تعيين كلمة مرور جديدة"
              : "Nouveau mot de passe"}
          </h1>
        </div>

        {/* Toggle Tabs */}
        <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
              setInfo("");
            }}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              mode === "login" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            {t.nav.login}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
              setInfo("");
            }}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              mode === "register" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            {t.nav.register}
          </button>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          {mode === "register" && (
            <>
              {/* Role selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">{t.auth.roleLabel}</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole("BRAND")}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-bold transition ${
                      role === "BRAND"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    <Building2 className="h-5 w-5" />
                    {t.auth.roleBrand}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("CREATOR")}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-bold transition ${
                      role === "CREATOR"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    <Video className="h-5 w-5" />
                    {t.auth.roleCreator}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.auth.fullName}</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              {role === "BRAND" ? (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">{t.auth.companyName}</label>
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">{t.campaigns.niche}</label>
                  <select
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  >
                    {NICHES.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n[lang]}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">{t.auth.city}</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  >
                    {MOROCCAN_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">{t.auth.phone}</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="06..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          {mode === "verify" && (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-center text-xs text-slate-600">
                {lang === "ar" ? "البريد الإلكتروني:" : "E-mail :"}{" "}
                <strong className="text-slate-900">{verifyEmail || email}</strong>
              </div>
              <div>
                <label className="mb-1.5 block text-center text-xs font-bold text-slate-700">
                  {lang === "ar" ? "أدخل رمز التأكيد (6 أرقام)" : "Entrez le code à 6 chiffres"}
                </label>
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  autoComplete="one-time-code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.5em] text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>
              <div className="text-center">
                <button
                  type="button"
                  disabled={resendCooldown > 0}
                  onClick={handleResendOtp}
                  className="text-xs font-bold text-emerald-700 hover:underline disabled:text-slate-400"
                >
                  {resendCooldown > 0
                    ? lang === "ar"
                      ? `إعادة إرسال الرمز بعد ${resendCooldown} ثانية`
                      : `Renvoyer le code dans ${resendCooldown}s`
                    : lang === "ar"
                    ? "لم يصلك الرمز؟ إعادة الإرسال"
                    : "Code non reçu ? Renvoyer"}
                </button>
              </div>
            </div>
          )}

          {mode !== "reset" && mode !== "verify" && (
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">{t.auth.email}</label>
              <input
                required
                type="email"
                name={mode === "register" ? "new-email" : "email"}
                autoComplete={mode === "register" ? "off" : "username"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {mode !== "forgot" && mode !== "verify" && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">
                  {mode === "reset"
                    ? lang === "ar"
                      ? "كلمة المرور الجديدة"
                      : "Nouveau mot de passe"
                    : t.auth.password}
                </label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setError("");
                      setInfo("");
                    }}
                    className="text-[11px] font-bold text-emerald-700 hover:underline"
                  >
                    {lang === "ar" ? "نسيت كلمة المرور؟" : "Mot de passe oublié ?"}
                  </button>
                )}
              </div>
              <input
                required
                type="password"
                minLength={6}
                name={mode === "register" ? "new-password" : "password"}
                autoComplete={mode === "register" || mode === "reset" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700">{error}</div>
          )}

          {info && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
              <div>{info}</div>
              {devResetUrl && (
                <a
                  href={devResetUrl}
                  className="mt-2 inline-block text-indigo-700 underline"
                >
                  {lang === "ar"
                    ? "فتح رابط إعادة التعيين (وضع التطوير)"
                    : "Ouvrir le lien de réinitialisation (Dev)"}
                </a>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
          >
            {loading
              ? "..."
              : mode === "login"
              ? t.auth.loginBtn
              : mode === "register"
              ? t.auth.registerBtn
              : mode === "forgot"
              ? lang === "ar"
                ? "إرسال رابط الاستعادة"
                : "Envoyer le lien"
              : mode === "verify"
              ? lang === "ar"
                ? "تأكيد الحساب والدخول"
                : "Vérifier et se connecter"
              : lang === "ar"
              ? "حفظ كلمة المرور الجديدة"
              : "Enregistrer le mot de passe"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-slate-500">Loading...</div>}>
      <AuthContent />
    </Suspense>
  );
}
