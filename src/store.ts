import { create } from 'zustand';

export interface Document {
  name: string;
  size: string;
  chunks: number;
  status: "Active" | "Syncing" | "Pending" | "Error";
  date: string;
  type: string;
  base64?: string;
  textContent?: string;
}

export interface TicketStats {
  openTickets:        number;
  resolvedThisPeriod: number;
  escalated:          number;
  escalationRate:     string;
  avgResolutionTime:  string;
  aiDraftsReady:      number;
  sentimentPct:       { positive: number; neutral: number; frustrated: number };
  categoryStats:      { name: string; value: number; count: number }[];
  volumeTrend:        { name: string; count: number }[];
  miniBarData:        { day: string; value: number }[];
  channelReplyRates?: { channel: string; data: { day: string; secs: number }[] }[];
}

export interface AIInsights {
  recommendation:  string;
  recurringIssues: { title: string; count: number; severity: 'High' | 'Medium' | 'Low' }[];
}

export type AiProviderType = 'openai' | 'local';
export type AiConnectionStatus = 'not_configured' | 'connecting' | 'connected' | 'disconnected' | 'failed';

export interface AiProviderConfig {
  aiProvider: AiProviderType;
  localAiBaseUrl: string;
  localAiModel: string;
  hasLocalAiApiKey: boolean;
  localAiTemperature: number;
  localAiMaxTokens: number;
  localAiTimeoutMs: number;
  localAiContextWindow: number;
  localAiLastTestedAt: string | null;
  localAiLastStatus: AiConnectionStatus;
  localAiLastError: string | null;
  localAiLastLatencyMs: number | null;
  aiProviderUpdatedAt: string | null;
  loopbackAllowed?: boolean;
}

export interface AiProviderUpdatePayload {
  aiProvider?: AiProviderType;
  localAiBaseUrl?: string | null;
  localAiModel?: string | null;
  localAiApiKey?: string;
  clearLocalAiApiKey?: boolean;
  localAiTemperature?: number;
  localAiMaxTokens?: number;
  localAiTimeoutMs?: number;
  localAiContextWindow?: number;
}

interface AppState {
  documents: Document[];
  setDocuments: (docs: Document[] | ((prev: Document[]) => Document[])) => void;
  hydrateDocuments: (docs: Document[]) => void;
  brandVoice: string;
  setBrandVoice: (voice: string) => void;
  businessIdentity: string;
  setBusinessIdentity: (identity: string) => void;

  tickets: any[];
  setTickets: (tickets: any[] | ((prev: any[]) => any[])) => void;
  isFetchingTickets: boolean;
  fetchTickets: () => Promise<void>;

  // Real stats from DB
  ticketStats:        TicketStats | null;
  isFetchingStats:    boolean;
  fetchTicketStats:   (days?: number) => Promise<void>;

  // AI insights
  aiInsights:         AIInsights | null;
  isFetchingInsights: boolean;
  fetchAIInsights:    () => Promise<void>;

  // Kept as a no-op so existing callers (Dashboard) keep working.
  syncTickets: () => Promise<void>;

  // Take over a ticket (remove from list, server increments resolved via reply endpoint)
  takeOverTicket: (ticketId: string) => void;

  // Sidebar seen tracking — stored in DB, not localStorage
  markSectionSeen: (section: 'inbox' | 'escalations') => Promise<void>;

  // Facebook channel toggle — stored in DB
  facebookEnabled: boolean;
  setFacebookEnabled: (enabled: boolean) => Promise<void>;

  instagramEnabled: boolean;
  setInstagramEnabled: (enabled: boolean) => Promise<void>;

  // Automation settings — stored in DB
  aiAutoDrafting: boolean;
  setAiAutoDrafting: (val: boolean) => Promise<void>;
  autoClassification: boolean;
  setAutoClassification: (val: boolean) => Promise<void>;
  sentimentTracking: boolean;
  setSentimentTracking: (val: boolean) => Promise<void>;

  aiDrafts: Record<string, { status: "draft" | "escalated"; reason?: string; draft?: string }>;
  setAiDrafts: (
    drafts:
      | Record<string, { status: "draft" | "escalated"; reason?: string; draft?: string }>
      | ((prev: Record<string, { status: "draft" | "escalated"; reason?: string; draft?: string }>) => Record<string, { status: "draft" | "escalated"; reason?: string; draft?: string }>)
  ) => void;

  token: string | null;
  setToken: (token: string | null) => void;
  user: any | null;
  setUser: (user: any | null) => void;
  pendingPlan?: string | null;
  setPendingPlan?: (plan: string | null) => void;
  saveKnowledgeBase: () => Promise<void>;
  showOnboarding: boolean;
  setShowOnboarding: (show: boolean) => void;

  // Multi-AI Provider state & actions
  aiProviderConfig: AiProviderConfig | null;
  aiConnectionStatus: AiConnectionStatus;
  isLoadingAiProvider: boolean;
  isTestingAiConnection: boolean;
  isDiscoveringModels: boolean;
  isTestingAiResponse: boolean;
  discoveredModels: string[];
  hydrateAiProviderConfig: (config: AiProviderConfig | null) => void;
  fetchAiProviderConfig: () => Promise<AiProviderConfig | null>;
  saveAiProviderConfig: (payload: AiProviderUpdatePayload) => Promise<{ ok: boolean; data?: AiProviderConfig; error?: string }>;
  testAiConnection: (overrides?: Partial<AiProviderUpdatePayload>) => Promise<{ ok: boolean; data?: any; error?: string }>;
  discoverAiModels: (overrides?: Partial<AiProviderUpdatePayload>) => Promise<{ ok: boolean; models?: string[]; latencyMs?: number; error?: string }>;
  testAiResponse: (prompt?: string, overrides?: Partial<AiProviderUpdatePayload>) => Promise<{ ok: boolean; data?: any; error?: string }>;

  // Lead Lifecycle & Automation
  leadStats: any | null;
  fetchLeadStats: (days?: number) => Promise<any | null>;
  leadFilter: 'all_conversations' | 'all_leads' | 'QUALIFIED' | 'ELIMINATED' | 'NOT_REPLYING' | 'LOST';
  setLeadFilter: (filter: 'all_conversations' | 'all_leads' | 'QUALIFIED' | 'ELIMINATED' | 'NOT_REPLYING' | 'LOST') => void;
  isAnalyzingLeads: boolean;
  analyzeExistingLeads: () => Promise<{ ok: boolean; data?: any; error?: string }>;
  updateLeadClassification: (leadId: string, payload: { qualificationStatus?: string; engagementStatus?: string; reason?: string }) => Promise<{ ok: boolean; data?: any; error?: string }>;
}

const getApiUrl = () => import.meta.env.VITE_API_URL || 'https://careagent-ai-be-production.up.railway.app';

export const useAppStore = create<AppState>((set, get) => ({
  // ── Documents ──────────────────────────────────────────
  documents: [],
  setDocuments: (updater) => {
    set((state) => ({
      documents: typeof updater === 'function' ? updater(state.documents) : updater,
    }));
    // Real edits (add/remove a document) save immediately, which also
    // triggers a full RAG re-embed on the backend — that's intentional
    // and correct for an actual change.
    get().saveKnowledgeBase();
  },
  // Loads documents into local state WITHOUT saving/re-embedding — for
  // hydrating from a fresh /api/user/me response (page load, login),
  // where the documents already exist on the server exactly as given and
  // writing them straight back is pure waste. This was previously done
  // by calling setDocuments() itself, which meant every page load or
  // login silently re-saved the knowledge base and re-ran the full
  // OpenAI embedding pipeline for every document, on every visit — a
  // real, ongoing cost with zero purpose, since nothing had changed.
  hydrateDocuments: (docs) => { set({ documents: docs }); },

  // ── Brand / Identity ───────────────────────────────────
  brandVoice: 'Professional, concise, but friendly. Use emojis occasionally.',
  setBrandVoice: (brandVoice) => { set({ brandVoice }); },

  businessIdentity: 'We are a fast-growing SaaS company that sells productivity software. Our customers are busy professionals.',
  setBusinessIdentity: (businessIdentity) => { set({ businessIdentity }); },

  // ── Tickets (live inbox) ───────────────────────────────
  tickets: [],
  setTickets: (updater) =>
    set((state) => ({
      tickets: typeof updater === 'function' ? updater(state.tickets) : updater,
    })),
  isFetchingTickets: false,
  fetchTickets: async () => {
    const { token } = get();
    if (!token) return;

    set({ isFetchingTickets: true });
    try {
      // Fetch every channel in parallel. Each fetch fails independently
      // (Promise.allSettled + a per-response .ok check).
      const [livechatRes, facebookRes, instagramRes, whatsappRes] = await Promise.allSettled([
        fetch(`${getApiUrl()}/api/livechat/tickets`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${getApiUrl()}/api/facebook/tickets`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${getApiUrl()}/api/instagram/tickets`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${getApiUrl()}/api/whatsapp/tickets`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const livechatTickets: any[] = [];
      if (livechatRes.status === 'fulfilled' && livechatRes.value.ok) {
        const data = await livechatRes.value.json();
        if (Array.isArray(data)) livechatTickets.push(...data);
      }

      const facebookTickets: any[] = [];
      if (facebookRes.status === 'fulfilled' && facebookRes.value.ok) {
        const data = await facebookRes.value.json();
        if (Array.isArray(data)) facebookTickets.push(...data);
      }

      const instagramTickets: any[] = [];
      if (instagramRes.status === 'fulfilled' && instagramRes.value.ok) {
        const data = await instagramRes.value.json();
        if (Array.isArray(data)) instagramTickets.push(...data);
      }

      const whatsappTickets: any[] = [];
      if (whatsappRes.status === 'fulfilled' && whatsappRes.value.ok) {
        const data = await whatsappRes.value.json();
        if (Array.isArray(data)) whatsappTickets.push(...data.map((t: any) => ({ ...t, channel: 'whatsapp' })));
      }

      const realTickets = [...livechatTickets, ...facebookTickets, ...instagramTickets, ...whatsappTickets];

      // A brand-new account with no channels connected yet has zero real
      // tickets, and that's exactly what should be shown — an empty
      // inbox, handled by the UI's own "No active tickets!" state.
      // Previously this substituted hardcoded mock tickets whenever
      // realTickets was empty, which meant every new signup saw fake
      // Facebook/WhatsApp/etc. messages indistinguishable from real ones.
      set({ tickets: realTickets });
    } catch (err) {
      console.error('Could not fetch tickets:', err);
      set({ tickets: [] });
    } finally {
      set({ isFetchingTickets: false });
    }
  },

  // ── Sync (no-op) ───────────────────────────────────────
  // This used to pull the Gmail inbox into the database. Gmail has been
  // removed, and every other channel arrives by webhook, so there is
  // nothing to sync. Kept so existing callers don't break.
  syncTickets: async () => {},

  // ── Take Over Ticket ───────────────────────────────────
  takeOverTicket: (ticketId: string) => {
    set((state) => ({
      tickets: state.tickets.filter((t) => t.id !== ticketId),
      aiDrafts: (() => {
        const d = { ...state.aiDrafts };
        delete d[ticketId];
        return d;
      })(),
    }));
    // No local resolved increment — the DB is the source of truth via /api/tickets/stats
  },

  // ── Mark Section Seen (DB) ─────────────────────────────
  markSectionSeen: async (section: 'inbox' | 'escalations') => {
    const { token } = get();
    if (!token) return;
    const field = section === 'inbox' ? 'lastSeenInboxAt' : 'lastSeenEscalAt';
    try {
      await fetch(`${getApiUrl()}/api/user/preferences`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ [field]: new Date().toISOString() }),
      });
      // Update local user object so sidebar re-renders immediately
      set((state) => ({
        user: state.user ? { ...state.user, [field]: new Date().toISOString() } : state.user
      }));
    } catch (err) {
      console.error('markSectionSeen failed:', err);
    }
  },

  // ── Pending Plan ──────────────────────────────────────
  pendingPlan: null,
  setPendingPlan: (plan) => set({ pendingPlan: plan }),

  // ── Facebook Toggle (DB) ───────────────────────────────
  facebookEnabled: true, // will be overwritten by user profile load in App.tsx
  setFacebookEnabled: async (enabled: boolean) => {
    const { token } = get();
    set({ facebookEnabled: enabled });
    if (!token) return;
    try {
      await fetch(`${getApiUrl()}/api/user/preferences`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ facebookEnabled: enabled }),
      });
      // Re-pull tickets so a paused/resumed Facebook channel reflects immediately
      get().fetchTickets();
    } catch (err) {
      console.error('setFacebookEnabled failed:', err);
    }
  },

  // ── Instagram Toggle (DB) ──────────────────────────────
  instagramEnabled: true, // will be overwritten by user profile load in App.tsx
  setInstagramEnabled: async (enabled: boolean) => {
    const { token } = get();
    set({ instagramEnabled: enabled });
    if (!token) return;
    try {
      await fetch(`${getApiUrl()}/api/user/preferences`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ instagramEnabled: enabled }),
      });
      get().fetchTickets();
    } catch (err) {
      console.error('setInstagramEnabled failed:', err);
    }
  },

  // ── Automation Settings (DB) ──────────────────────────
  aiAutoDrafting: true,
  setAiAutoDrafting: async (val: boolean) => {
    set({ aiAutoDrafting: val });
    const { token } = get();
    if (!token) return;
    await fetch(`${getApiUrl()}/api/user/preferences`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ aiAutoDrafting: val }),
    }).catch(console.error);
  },
  autoClassification: true,
  setAutoClassification: async (val: boolean) => {
    set({ autoClassification: val });
    const { token } = get();
    if (!token) return;
    await fetch(`${getApiUrl()}/api/user/preferences`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ autoClassification: val }),
    }).catch(console.error);
  },
  sentimentTracking: false,
  setSentimentTracking: async (val: boolean) => {
    set({ sentimentTracking: val });
    const { token } = get();
    if (!token) return;
    await fetch(`${getApiUrl()}/api/user/preferences`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sentimentTracking: val }),
    }).catch(console.error);
  },

  // ── Real Stats ─────────────────────────────────────────
  ticketStats:     null,
  isFetchingStats: false,
  fetchTicketStats: async (days = 30) => {
    const { token } = get();
    if (!token) return;
    set({ isFetchingStats: true });
    try {
      const res = await fetch(`${getApiUrl()}/api/tickets/stats?days=${days}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) set({ ticketStats: await res.json() });
    } catch (err) {
      console.error('Stats fetch failed:', err);
    } finally {
      set({ isFetchingStats: false });
    }
  },

  // ── AI Insights ────────────────────────────────────────
  aiInsights:         null,
  isFetchingInsights: false,
  fetchAIInsights: async () => {
    const { token } = get();
    if (!token) return;
    set({ isFetchingInsights: true });
    try {
      const res = await fetch(`${getApiUrl()}/api/tickets/insights`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) set({ aiInsights: await res.json() });
    } catch (err) {
      console.error('Insights fetch failed:', err);
    } finally {
      set({ isFetchingInsights: false });
    }
  },

  // ── AI Drafts ──────────────────────────────────────────
  aiDrafts: {},
  setAiDrafts: (updater) =>
    set((state) => ({
      aiDrafts: typeof updater === 'function' ? updater(state.aiDrafts) : updater,
    })),

  // ── Auth ───────────────────────────────────────────────
  token: localStorage.getItem('careagent_token'),
  setToken: (token) => {
    if (token) {
      localStorage.setItem('careagent_token', token);
    } else {
      // Logout — clear token and reset ALL in-memory state
      localStorage.removeItem('careagent_token');
      set({
        tickets: [],
        aiDrafts: {},
        pendingPlan: null,
        facebookEnabled: true,
        instagramEnabled: true,
        aiAutoDrafting: true,
        autoClassification: true,
        sentimentTracking: false,
        ticketStats: null,
        aiInsights: null,
        user: null,
        documents: [],
        brandVoice: 'Professional, concise, but friendly. Use emojis occasionally.',
        businessIdentity: 'We are a fast-growing SaaS company that sells productivity software. Our customers are busy professionals.',
        aiProviderConfig: null,
        aiConnectionStatus: 'not_configured',
        isLoadingAiProvider: false,
        isTestingAiConnection: false,
        isDiscoveringModels: false,
        isTestingAiResponse: false,
        discoveredModels: [],
      });
    }
    set({ token });
  },
  user:    null,
  setUser: (user) => {
    // Sync channel/automation settings from DB when user profile loads
    if (user) {
      set({
        user,
        facebookEnabled:    user.facebookEnabled    ?? true,
        instagramEnabled:   user.instagramEnabled    ?? true,
        aiAutoDrafting:     user.aiAutoDrafting     ?? true,
        autoClassification: user.autoClassification ?? true,
        sentimentTracking:  user.sentimentTracking  ?? false,
      });
    } else {
      set({ user: null });
    }
  },

  // ── Onboarding ─────────────────────────────────────────
  showOnboarding: false,
  setShowOnboarding: (show) => set({ showOnboarding: show }),

  // ── Knowledge Base ─────────────────────────────────────
  saveKnowledgeBase: async () => {
    const state = get();
    if (!state.token) return;
    try {
      // Strip base64 field before saving — only keep metadata and textContent
      const docsToSave = state.documents.map(({ base64, ...rest }) => rest);
      await fetch(`${getApiUrl()}/api/user/knowledge-base`, {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          Authorization:   `Bearer ${state.token}`,
        },
        body: JSON.stringify({
          documents:        docsToSave,
          businessIdentity: state.businessIdentity,
          brandVoice:       state.brandVoice,
        }),
      });
    } catch (err) {
      console.error('Failed to save knowledge base', err);
    }
  },

  // ── Multi-AI Provider ──────────────────────────────────
  aiProviderConfig: null,
  aiConnectionStatus: 'not_configured',
  isLoadingAiProvider: false,
  isTestingAiConnection: false,
  isDiscoveringModels: false,
  isTestingAiResponse: false,
  discoveredModels: [],

  hydrateAiProviderConfig: (config) => {
    if (!config) {
      set({ aiProviderConfig: null, aiConnectionStatus: 'not_configured' });
      return;
    }
    set({
      aiProviderConfig: config,
      aiConnectionStatus: config.localAiLastStatus || 'not_configured',
    });
  },

  fetchAiProviderConfig: async () => {
    const { token } = get();
    if (!token) return null;
    set({ isLoadingAiProvider: true });
    try {
      const res = await fetch(`${getApiUrl()}/api/user/ai-provider`, {
        headers: { Authorization: `Bearer ${token}`, 'Cache-Control': 'no-store' },
      });
      if (!res.ok) return null;
      const data: AiProviderConfig = await res.json();
      set({
        aiProviderConfig: data,
        aiConnectionStatus: data.localAiLastStatus || 'not_configured',
      });
      return data;
    } catch (err) {
      console.error('Failed to fetch AI provider config:', err);
      return null;
    } finally {
      set({ isLoadingAiProvider: false });
    }
  },

  saveAiProviderConfig: async (payload) => {
    const { token } = get();
    if (!token) return { ok: false, error: 'Not authenticated' };
    try {
      const res = await fetch(`${getApiUrl()}/api/user/ai-provider`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: json.error || 'Failed to save AI provider configuration' };
      }
      set({
        aiProviderConfig: json,
        aiConnectionStatus: json.localAiLastStatus || 'not_configured',
      });
      return { ok: true, data: json };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Network error while saving configuration' };
    }
  },

  testAiConnection: async (overrides) => {
    const { token } = get();
    if (!token) return { ok: false, error: 'Not authenticated' };
    set({ isTestingAiConnection: true, aiConnectionStatus: 'connecting' });
    try {
      const res = await fetch(`${getApiUrl()}/api/user/ai-provider/test-connection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(overrides || {}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        set((state) => ({
          aiConnectionStatus: 'failed',
          aiProviderConfig: state.aiProviderConfig
            ? { ...state.aiProviderConfig, localAiLastStatus: 'failed', localAiLastError: json.error || 'Connection failed' }
            : state.aiProviderConfig,
        }));
        return { ok: false, error: json.error || 'Connection failed' };
      }
      const models = Array.isArray(json.models) ? json.models : [];
      set((state) => ({
        aiConnectionStatus: 'connected',
        discoveredModels: models.length > 0 ? models : state.discoveredModels,
        aiProviderConfig: state.aiProviderConfig
          ? {
              ...state.aiProviderConfig,
              localAiLastStatus: 'connected',
              localAiLastError: null,
              localAiLastLatencyMs: json.latencyMs ?? null,
              localAiLastTestedAt: json.testedAt ?? new Date().toISOString(),
            }
          : state.aiProviderConfig,
      }));
      return { ok: true, data: json };
    } catch (err: any) {
      set({ aiConnectionStatus: 'failed' });
      return { ok: false, error: err?.message || 'Connection failed' };
    } finally {
      set({ isTestingAiConnection: false });
    }
  },

  discoverAiModels: async (overrides) => {
    const { token } = get();
    if (!token) return { ok: false, error: 'Not authenticated' };
    set({ isDiscoveringModels: true });
    try {
      const res = await fetch(`${getApiUrl()}/api/user/ai-provider/discover-models`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(overrides || {}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: json.error || 'Failed to discover models' };
      }
      const modelIds = Array.isArray(json.models) ? json.models.map((m: any) => m.id).filter(Boolean) : [];
      set({ discoveredModels: modelIds });
      return { ok: true, models: modelIds, latencyMs: json.latencyMs };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Failed to discover models' };
    } finally {
      set({ isDiscoveringModels: false });
    }
  },

  testAiResponse: async (prompt, overrides) => {
    const { token } = get();
    if (!token) return { ok: false, error: 'Not authenticated' };
    set({ isTestingAiResponse: true });
    try {
      const res = await fetch(`${getApiUrl()}/api/user/ai-provider/test-response`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...(overrides || {}), ...(prompt ? { prompt } : {}) }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: json.error || 'Test response failed' };
      }
      return { ok: true, data: json };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Test response failed' };
    } finally {
      set({ isTestingAiResponse: false });
    }
  },

  leadStats: null,
  leadFilter: 'all_conversations',
  setLeadFilter: (leadFilter) => set({ leadFilter }),
  isAnalyzingLeads: false,
  fetchLeadStats: async (days = 30) => {
    const { token } = get();
    if (!token) return null;
    try {
      const res = await fetch(`${getApiUrl()}/api/leads/stats?days=${days}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      const data = await res.json();
      set({ leadStats: data });
      return data;
    } catch {
      return null;
    }
  },
  analyzeExistingLeads: async () => {
    const { token, fetchTickets, fetchLeadStats } = get();
    if (!token) return { ok: false, error: 'Not authenticated' };
    set({ isAnalyzingLeads: true });
    try {
      const res = await fetch(`${getApiUrl()}/api/leads/analyze-existing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ limit: 25 }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: json.error || 'Analysis failed' };
      await Promise.all([fetchTickets(), fetchLeadStats(30)]);
      return { ok: true, data: json };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Network error' };
    } finally {
      set({ isAnalyzingLeads: false });
    }
  },
  updateLeadClassification: async (leadId, payload) => {
    const { token, fetchTickets, fetchLeadStats } = get();
    if (!token) return { ok: false, error: 'Not authenticated' };
    try {
      const res = await fetch(`${getApiUrl()}/api/leads/${leadId}/classification`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: json.error || 'Update failed' };
      await Promise.all([fetchTickets(), fetchLeadStats(30)]);
      return { ok: true, data: json };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Network error' };
    }
  },
}));
