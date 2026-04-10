import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import ChatComposer from "@/components/ChatComposer";
import ChatSidebar from "@/components/ChatSidebar";
import ChatToolbar from "@/components/ChatToolbar";
import ChatWindow from "@/components/ChatWindow";
import Navbar from "@/components/Navbar";
import RagTracePanel from "@/components/RagTracePanel";
import {
  api,
  type AskResponsePayload,
  type Chat,
  type Message,
  type User,
} from "@/services/api";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingChats, setLoadingChats] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [ragTrace, setRagTrace] = useState<Pick<
    AskResponsePayload,
    "rag_used" | "rag_hits" | "rag_steps"
  > | null>(null);
  const [clearRagBusy, setClearRagBusy] = useState(false);

  const loadMe = useCallback(async () => {
    const { data } = await api.get<User>("/auth/me");
    setUser(data);
  }, []);

  const loadChats = useCallback(async () => {
    setLoadingChats(true);
    const { data } = await api.get<Chat[]>("/chats");
    setChats(data);
    setLoadingChats(false);
  }, []);

  const loadMessages = useCallback(async (chatId: number) => {
    const { data } = await api.get<Message[]>(`/chats/${chatId}/messages`);
    setMessages(data);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }
    loadMe().catch(() => router.replace("/login"));
    loadChats().catch(() => router.replace("/login"));
  }, [router, loadMe, loadChats]);

  useEffect(() => {
    if (activeId) loadMessages(activeId).catch(() => {});
  }, [activeId, loadMessages]);

  const onNewChat = () => {
    setActiveId(null);
    setMessages([]);
    setRagTrace(null);
  };

  const clearRagIndex = async () => {
    if (
      !confirm(
        "Clear all embedded RAG chunks? Retrieval will stop repeating old passages until you upload documents again.",
      )
    ) {
      return;
    }
    setClearRagBusy(true);
    try {
      await api.post("/rag/clear");
      setRagTrace(null);
    } catch {
      alert("Could not clear index. Check the API.");
    } finally {
      setClearRagBusy(false);
    }
  };

  const onAskDone = async (data: AskResponsePayload) => {
    setRagTrace({
      rag_used: data.rag_used,
      rag_hits: data.rag_hits,
      rag_steps: data.rag_steps,
    });
    setActiveId(data.chat_id);
    await loadChats();
    await loadMessages(data.chat_id);
  };

  if (!user) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 text-slate-500">
        <div className="h-8 w-8 animate-pulse rounded-lg bg-accent/20" />
        <p className="text-sm">Loading…</p>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-grid-fade">
      <Navbar userPlan={user.plan} />
      <div className="mt-14 flex min-h-0 flex-1">
        <ChatSidebar
          chats={chats}
          activeId={activeId}
          onSelect={(id) => setActiveId(id)}
          onNew={onNewChat}
          loading={loadingChats}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onClearRag={() => void clearRagIndex()}
          clearRagBusy={clearRagBusy}
        />
        <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-surface/20">
          <ChatToolbar
            sidebarOpen={sidebarOpen}
            onToggle={() => setSidebarOpen((o) => !o)}
          />
          <ChatWindow messages={messages} sending={sending} />
          <RagTracePanel trace={ragTrace} />
          <ChatComposer
            value={input}
            onChange={setInput}
            onSendComplete={(data) => void onAskDone(data)}
            sending={sending}
            setSending={setSending}
            activeChatId={activeId}
            onErrorRestoreInput={(t) => setInput(t)}
          />
        </main>
      </div>
    </div>
  );
}
