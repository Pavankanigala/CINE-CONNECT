import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, MessageSquare, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

interface ConversationSummary {
  partnerId: string;
  partnerName: string;
  partnerAvatar: string;
  partnerRole: string;
  partnerVerified: boolean;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  body: string;
  created_at: string;
}

interface PartnerInfo {
  id: string;
  full_name: string;
  avatar_url: string;
  role: string;
  account_verified: number;
}

export const MessagesPage: React.FC = () => {
  const { user, refreshSession } = useAuth();
  const [searchParams] = useSearchParams();
  const initialPartner = searchParams.get('with') || '';

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activePartnerId, setActivePartnerId] = useState(initialPartner);
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(initialPartner));
  const [partnerInfo, setPartnerInfo] = useState<PartnerInfo | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const loadConversations = useCallback(async () => {
    const res = await apiRequest<{ conversations: ConversationSummary[] }>('/messages/conversations');
    setConversations(res.conversations);
    if (!activePartnerId && res.conversations.length > 0) {
      setActivePartnerId(res.conversations[0].partnerId);
    }
  }, [activePartnerId]);

  const loadThread = useCallback(async (partnerId: string) => {
    if (!partnerId) return;
    const res = await apiRequest<{ partner: PartnerInfo; messages: ChatMessage[] }>(
      `/messages/thread/${partnerId}`
    );
    setPartnerInfo(res.partner);
    setMessages(res.messages);
    void refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    if (user) {
      void loadConversations();
    }
  }, [user, loadConversations]);

  useEffect(() => {
    if (activePartnerId) {
      void loadThread(activePartnerId);
    }
  }, [activePartnerId, loadThread]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePartnerId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await apiRequest<{ message: ChatMessage }>('/messages', {
        method: 'POST',
        body: JSON.stringify({ receiverId: activePartnerId, body: draft }),
      });
      setMessages((prev) => [...prev, res.message]);
      setDraft('');
      void loadConversations();
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-zinc-300">
        Please sign in to access direct messages.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 font-display text-2xl font-bold text-white sm:text-3xl">
        Direct Messages
      </h1>

      <div className="cinema-card grid min-h-[540px] overflow-hidden rounded-3xl md:grid-cols-12">
        {/* THREAD LIST */}
        <aside
          className={`border-b border-white/10 bg-obsidian/60 md:col-span-4 md:block md:border-b-0 md:border-r ${
            mobileShowThread ? 'hidden' : 'block'
          }`}
        >
          <div className="border-b border-white/10 px-4 py-3 text-xs font-bold uppercase tracking-wider text-gold-400">
            Conversations
          </div>
          <div className="divide-y divide-white/5">
            {conversations.length === 0 ? (
              <p className="p-6 text-center text-xs text-zinc-500">
                No conversations yet. Message a talent or recruiter from their profile!
              </p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.partnerId}
                  onClick={() => {
                    setActivePartnerId(c.partnerId);
                    setMobileShowThread(true);
                  }}
                  className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${
                    activePartnerId === c.partnerId ? 'bg-gold-500/10' : 'hover:bg-white/5'
                  }`}
                >
                  <img
                    src={c.partnerAvatar || '/images/talent-ananya.png'}
                    alt={c.partnerName}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-white">
                        {c.partnerName}
                      </span>
                      {c.unreadCount > 0 && (
                        <span className="rounded-full bg-gold-500 px-1.5 py-0.5 text-[10px] font-bold text-black">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-zinc-400">{c.lastMessage}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* ACTIVE CHAT */}
        <section
          className={`flex-col md:col-span-8 md:flex ${
            mobileShowThread ? 'flex' : 'hidden'
          }`}
        >
          {partnerInfo ? (
            <>
              <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5 sm:px-5">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  className="rounded-lg border border-white/10 p-1.5 text-zinc-300 hover:bg-white/5 md:hidden"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <img
                  src={partnerInfo.avatar_url || '/images/talent-ananya.png'}
                  alt={partnerInfo.full_name}
                  className="h-9 w-9 rounded-full object-cover"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-white">{partnerInfo.full_name}</span>
                    {partnerInfo.account_verified === 1 && (
                      <BadgeCheck className="h-4 w-4 text-gold-400" />
                    )}
                  </div>
                  <span className="text-[11px] uppercase tracking-wider text-zinc-400">
                    {partnerInfo.role}
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-5 max-h-[400px]">
                {messages.length === 0 ? (
                  <p className="py-12 text-center text-xs text-zinc-500">
                    Start the conversation with {partnerInfo.full_name}.
                  </p>
                ) : (
                  messages.map((m) => {
                    const mine = m.sender_id === user.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                            mine
                              ? 'bg-gold-500 text-black font-medium'
                              : 'border border-white/10 bg-obsidian text-zinc-200'
                          }`}
                        >
                          <p>{m.body}</p>
                          <span
                            className={`mt-1 block text-[10px] ${
                              mine ? 'text-black/70' : 'text-zinc-500'
                            }`}
                          >
                            {m.created_at}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} className="flex gap-2 border-t border-white/10 p-3 sm:p-4">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message regarding auditions, dates, or scripts..."
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-obsidian px-3.5 py-2.5 text-sm text-white focus:border-gold-500 focus:outline-none sm:px-4"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="gold-button inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm sm:px-5"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-12 text-center text-zinc-500">
              <MessageSquare className="mb-3 h-10 w-10 text-gold-500/40" />
              <p className="text-sm">Select a conversation to view messages.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
