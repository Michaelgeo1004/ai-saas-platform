import Link from "next/link";
import { useRouter } from "next/router";

type Props = {
  userPlan?: string;
  /** True → Sign in / Sign up. Omit on dashboard (logged-in only view). */
  guestNav?: boolean;
  /** True → hide auth actions (pricing while resolving session). */
  authLoading?: boolean;
  onMenuClick?: () => void;
  showMenu?: boolean;
}

function PanelToggleIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-slate-300"
      aria-hidden
    >
      <rect x="3" y="3" width="18" height="18" rx="2" className="opacity-35" />
      <line x1="9" y1="3" x2="9" y2="21" />
      <line x1="14" y1="8" x2="19" y2="8" />
      <line x1="14" y1="12" x2="19" y2="12" />
      <line x1="14" y1="16" x2="19" y2="16" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Navbar({
  userPlan,
  guestNav,
  authLoading,
  onMenuClick,
  showMenu,
}: Props) {
  const router = useRouter();

  const logout = () => {
    localStorage.removeItem("token");
    router.push("/login");
  };

  const isGuest = guestNav === true;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 border-b border-white/[0.06] bg-surface/90 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
          {showMenu && onMenuClick && (
            <button
              type="button"
              onClick={onMenuClick}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 text-slate-300 hover:bg-white/5 hover:text-white"
              aria-label="Toggle chat sidebar"
            >
              <PanelToggleIcon />
            </button>
          )}
          <Link
            href="/"
            className="group flex min-w-0 items-center gap-2 text-[15px] font-semibold tracking-tight text-white"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white shadow-glow">
              L
            </span>
            <span className="truncate">
              Lo<span className="text-accent">om</span>
            </span>
          </Link>
        </div>

        <nav className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          <Link
            href="/pricing"
            className="rounded-lg px-2 py-1.5 text-xs text-slate-400 hover:text-white sm:text-sm"
          >
            Pricing
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg px-2 py-1.5 text-xs text-slate-400 hover:text-white sm:text-sm"
          >
            Chat
          </Link>

          {authLoading ? (
            <div
              className="h-9 w-24 shrink-0 animate-pulse rounded-lg bg-white/5 sm:w-28"
              aria-hidden
            />
          ) : isGuest ? (
            <>
              <Link
                href="/login"
                className="rounded-lg px-2 py-1.5 text-xs text-slate-400 hover:text-white sm:text-sm"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-white hover:bg-white/10 sm:text-sm"
              >
                Sign up
              </Link>
            </>
          ) : (
            <>
              {userPlan ? (
                <span className="inline-flex max-w-[4.5rem] truncate rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-accent-bright sm:max-w-none sm:text-[10px]">
                  {userPlan}
                </span>
              ) : null}
              <button
                type="button"
                onClick={logout}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 text-slate-400 hover:bg-white/5 hover:text-white"
                aria-label="Log out"
                title="Log out"
              >
                <LogoutIcon />
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
