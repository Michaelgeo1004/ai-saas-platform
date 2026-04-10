import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import Navbar from "@/components/Navbar";
import { api, type User } from "@/services/api";

export default function PricingPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutBusy, setCheckoutBusy] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setUser(null);
      setSessionReady(true);
      return;
    }
    api
      .get<User>("/auth/me")
      .then((r) => setUser(r.data))
      .catch(() => setUser(null))
      .finally(() => setSessionReady(true));
  }, []);

  const upgrade = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }
    setCheckoutError(null);
    setCheckoutBusy(true);
    try {
      const { data } = await api.post<{ checkout_url: string }>(
        "/billing/checkout",
        {},
        { timeout: 60_000 },
      );
      if (!data.checkout_url) {
        setCheckoutError(
          "No checkout URL returned. Check STRIPE_SECRET_KEY and STRIPE_PRICE_ID_PRO on the API.",
        );
        return;
      }
      window.location.href = data.checkout_url;
    } catch (err: unknown) {
      const detail =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : null;
      const msg =
        typeof detail === "string"
          ? detail
          : "Checkout failed. On the server, set STRIPE_SECRET_KEY, STRIPE_PRICE_ID_PRO, and use HTTPS webhook URL.";
      setCheckoutError(msg);
    } finally {
      setCheckoutBusy(false);
    }
  };

  const guestNav = sessionReady && user === null;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        userPlan={user?.plan}
        guestNav={guestNav}
        authLoading={!sessionReady}
      />
      <div className="mx-auto mt-14 flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 py-10 sm:py-16">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-white">Pricing</h1>
          <p className="mt-2 max-w-xl text-slate-400">
            Free tier uses your Ollama server. Pro uses Stripe to mark the account{" "}
            <code className="rounded bg-white/5 px-1 text-accent">plan=pro</code> and unlock
            Claude when <code className="rounded bg-white/5 px-1">ANTHROPIC_API_KEY</code> is set.
            Checkout calls only happen on this page — chat slowness is from the LLM, not Stripe.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-surface-card/60 p-8 shadow-panel backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white">Free</h2>
            <p className="mt-2 text-3xl font-bold text-white">$0</p>
            <ul className="mt-6 space-y-2 text-sm text-slate-400">
              <li>JWT auth and chat history</li>
              <li>Single and multi-agent modes</li>
              <li>RAG (FAISS + Ollama embeddings)</li>
              <li>Answers via Ollama</li>
            </ul>
            <Link
              href="/signup"
              className="mt-8 inline-block rounded-xl border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/[0.05]"
            >
              Get started
            </Link>
          </div>
          <div className="rounded-2xl border border-accent/30 bg-surface-card/60 p-8 shadow-panel backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white">Pro</h2>
            <p className="mt-2 text-3xl font-bold text-white">
              Stripe <span className="text-base font-normal text-slate-400">subscription</span>
            </p>
            <ul className="mt-6 space-y-2 text-sm text-slate-400">
              <li>Everything in Free</li>
              <li>Claude for chat when the API key is configured</li>
              <li>Optional Pinecone vector backend</li>
              <li>Cloudinary document pipeline</li>
            </ul>
            {checkoutError && (
              <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200/90">
                {checkoutError}
              </p>
            )}
            <button
              type="button"
              disabled={user?.plan === "pro" || checkoutBusy}
              onClick={() => void upgrade()}
              className="mt-8 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-panel transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {checkoutBusy
                ? "Redirecting…"
                : user?.plan === "pro"
                  ? "You are on Pro"
                  : "Upgrade with Stripe"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
