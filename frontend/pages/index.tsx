import { useEffect } from "react";
import { useRouter } from "next/router";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const t = typeof window !== "undefined" && localStorage.getItem("token");
    router.replace(t ? "/dashboard" : "/login");
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center text-slate-500">
      Redirecting…
    </div>
  );
}
