import * as React from "react";
import { SectionHeader } from "../components/SectionHeader";
import { Card } from "../components/Card";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Spinner } from "../components/ui/AtomsMisc";
import { useToast } from "../components/ToastProvider";
import { useAppStore, AiConnectionStatus } from "../store";
import {
  Cpu,
  Cloud,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
  Send,
  Save,
  ShieldCheck,
  Database,
  Eye,
  EyeOff,
  Server,
  Clock,
  Activity,
} from "lucide-react";

const STATUS_META: Record<
  AiConnectionStatus,
  { label: string; variant: "success" | "warn" | "danger" | "default" | "brand" }
> = {
  not_configured: { label: "Not Configured", variant: "default" },
  connecting: { label: "Connecting...", variant: "brand" },
  connected: { label: "Connected", variant: "success" },
  disconnected: { label: "Disconnected", variant: "warn" },
  failed: { label: "Connection Failed", variant: "danger" },
};

export const AIModels = () => {
  const { toast } = useToast();
  const {
    aiProviderConfig,
    aiConnectionStatus,
    isLoadingAiProvider,
    isTestingAiConnection,
    isDiscoveringModels,
    isTestingAiResponse,
    discoveredModels,
    fetchAiProviderConfig,
    saveAiProviderConfig,
    testAiConnection,
    discoverAiModels,
    testAiResponse,
  } = useAppStore();

  const [baseUrl, setBaseUrl] = React.useState("http://127.0.0.1:8080/v1");
  const [model, setModel] = React.useState("");
  const [apiKeyInput, setApiKeyInput] = React.useState("");
  const [showApiKey, setShowApiKey] = React.useState(false);
  const [clearSavedKey, setClearSavedKey] = React.useState(false);
  const [temperature, setTemperature] = React.useState("0.3");
  const [maxTokens, setMaxTokens] = React.useState("256");
  const [timeoutSec, setTimeoutSec] = React.useState("180");
  const [contextWindow, setContextWindow] = React.useState("4096");

  const [testPrompt, setTestPrompt] = React.useState(
    "Hello! Please confirm you are ready to assist customers in one short sentence."
  );
  const [testResult, setTestResult] = React.useState<{
    reply: string;
    modelUsed: string;
    latencyMs: number;
  } | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [isActivating, setIsActivating] = React.useState<"openai" | "local" | null>(null);

  React.useEffect(() => {
    fetchAiProviderConfig();
  }, [fetchAiProviderConfig]);

  React.useEffect(() => {
    if (!aiProviderConfig) return;
    setBaseUrl(aiProviderConfig.localAiBaseUrl || "http://127.0.0.1:8080/v1");
    setModel(aiProviderConfig.localAiModel || "");
    setTemperature(String(aiProviderConfig.localAiTemperature ?? 0.3));
    setMaxTokens(String(aiProviderConfig.localAiMaxTokens ?? 256));
    setTimeoutSec(String(Math.round((aiProviderConfig.localAiTimeoutMs ?? 180000) / 1000)));
    setContextWindow(String(aiProviderConfig.localAiContextWindow ?? 4096));
    setClearSavedKey(false);
  }, [aiProviderConfig]);

  const activeProvider = aiProviderConfig?.aiProvider === "local" ? "local" : "openai";
  const statusInfo = STATUS_META[aiConnectionStatus] || STATUS_META.not_configured;

  const buildLocalPayload = () => ({
    localAiBaseUrl: baseUrl.trim(),
    localAiModel: model.trim(),
    ...(apiKeyInput.trim() ? { localAiApiKey: apiKeyInput.trim() } : {}),
    ...(clearSavedKey ? { clearLocalAiApiKey: true } : {}),
    localAiTemperature: Number(temperature),
    localAiMaxTokens: Number(maxTokens),
    localAiTimeoutMs: Math.round(Number(timeoutSec) * 1000),
    localAiContextWindow: Number(contextWindow),
  });

  const handleSaveConfig = async () => {
    setIsSaving(true);
    const res = await saveAiProviderConfig(buildLocalPayload());
    setIsSaving(false);
    if (res.ok) {
      setApiKeyInput("");
      setClearSavedKey(false);
      toast("Local AI configuration saved.", "success");
    } else {
      toast(res.error || "Failed to save configuration.", "error");
    }
  };

  const handleActivateProvider = async (provider: "openai" | "local") => {
    setIsActivating(provider);
    const payload =
      provider === "local"
        ? { ...buildLocalPayload(), aiProvider: "local" as const }
        : { aiProvider: "openai" as const };
    const res = await saveAiProviderConfig(payload);
    setIsActivating(null);
    if (res.ok) {
      setApiKeyInput("");
      setClearSavedKey(false);
      toast(
        provider === "local"
          ? "Local AI activated for this workspace."
          : "OpenAI (GPT-4o-mini) activated for this workspace.",
        "success"
      );
    } else {
      toast(res.error || "Could not activate provider.", "error");
    }
  };

  const handleTestConnection = async () => {
    const res = await testAiConnection({
      localAiBaseUrl: baseUrl.trim(),
      localAiModel: model.trim(),
      ...(apiKeyInput.trim() ? { localAiApiKey: apiKeyInput.trim() } : {}),
      localAiTimeoutMs: Math.round(Number(timeoutSec) * 1000),
    });
    if (res.ok) {
      if (!model.trim() && res.data?.selectedModel) {
        setModel(res.data.selectedModel);
      }
      toast(`Connected in ${res.data?.latencyMs ?? 0} ms.`, "success");
    } else {
      toast(res.error || "Connection test failed.", "error");
    }
  };

  const handleDiscoverModels = async () => {
    const res = await discoverAiModels({
      localAiBaseUrl: baseUrl.trim(),
      ...(apiKeyInput.trim() ? { localAiApiKey: apiKeyInput.trim() } : {}),
    });
    if (res.ok) {
      const list = res.models || [];
      if (list.length > 0 && !model.trim()) {
        setModel(list[0]);
      }
      toast(
        list.length > 0
          ? `Discovered ${list.length} model(s).`
          : "Server responded, but no models were listed.",
        list.length > 0 ? "success" : "info"
      );
    } else {
      toast(res.error || "Failed to discover models.", "error");
    }
  };

  const handleTestResponse = async () => {
    setTestResult(null);
    const res = await testAiResponse(testPrompt, buildLocalPayload());
    if (res.ok && res.data) {
      setTestResult({
        reply: res.data.reply,
        modelUsed: res.data.modelUsed,
        latencyMs: res.data.latencyMs,
      });
      toast(`Test response generated in ${res.data.latencyMs} ms.`, "success");
    } else {
      toast(res.error || "Test AI response failed.", "error");
    }
  };

  if (isLoadingAiProvider && !aiProviderConfig) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[320px]">
        <Spinner size={24} className="text-brand" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-[1160px] mx-auto space-y-6">
      <SectionHeader
        title="AI Models"
        subtitle="Choose between OpenAI cloud inference or a self-hosted OpenAI-compatible Local AI server for customer support responses."
        actions={
          <Badge variant={activeProvider === "local" ? "brand" : "success"}>
            Active: {activeProvider === "local" ? "Local AI" : "OpenAI (GPT-4o-mini)"}
          </Badge>
        }
      />

      {/* Shared Knowledge Base Notice */}
      <Card className="bg-surface border-border-faint">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand/10 flex items-center justify-center flex-shrink-0 text-brand">
            <Database size={18} />
          </div>
          <div className="space-y-1 text-[13px]">
            <div className="font-bold text-text-primary">
              Shared Knowledge Base, Priority Facts &amp; Business Rules
            </div>
            <p className="text-text-muted leading-relaxed">
              Switching providers only changes the response-generation model. Both OpenAI and Local AI share the exact same Knowledge Base documents, vector database, priority facts, brand voice, custom AI instructions, and conversation history.{" "}
              <span className="font-semibold text-text-primary">
                Note:
              </span>{" "}
              Embeddings still use OpenAI <code className="font-mono text-[12px]">text-embedding-3-small</code> so existing vector indexes remain intact without re-indexing.
            </p>
          </div>
        </div>
      </Card>

      <Card className="bg-surface border-border-faint">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand/10 flex items-center justify-center flex-shrink-0 text-brand">
            <ShieldCheck size={18} />
          </div>
          <div className="space-y-1 text-[13px]">
            <div className="font-bold text-text-primary">
              Strict Provider Selection
            </div>
            <p className="text-text-muted leading-relaxed">
              Your selected AI provider is used exclusively for all AI-generated responses across connected communication channels.
              {activeProvider === "local"
                ? " Local AI responses never fall back to OpenAI; if Local AI is unavailable, the conversation requires manual attention."
                : " OpenAI responses never use your local AI server."}
            </p>
          </div>
        </div>
      </Card>

      {/* Provider Selection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* OpenAI Card */}
        <Card
          variant={activeProvider === "openai" ? "glow" : "default"}
          className="flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand/10 flex items-center justify-center text-brand">
                  <Cloud size={20} />
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-text-primary">OpenAI</h3>
                  <p className="text-[12px] text-text-muted font-mono">GPT-4o-mini</p>
                </div>
              </div>
              <Badge variant={activeProvider === "openai" ? "success" : "default"}>
                {activeProvider === "openai" ? "Active" : "Inactive"}
              </Badge>
            </div>

            <ul className="space-y-2 text-[13px] text-text-secondary">
              <li className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-brand flex-shrink-0" />
                Cloud-based response generation
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-brand flex-shrink-0" />
                Uses existing OpenAI backend configuration
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-brand flex-shrink-0" />
                Default provider for all workspaces
              </li>
            </ul>
          </div>

          <div className="pt-2 border-t border-border-faint flex items-center justify-between">
            <span className="text-[12px] text-text-muted">Zero local hardware required</span>
            <Button
              variant={activeProvider === "openai" ? "secondary" : "primary"}
              size="sm"
              disabled={activeProvider === "openai" || isActivating !== null}
              onClick={() => handleActivateProvider("openai")}
            >
              {isActivating === "openai" ? "Activating..." : activeProvider === "openai" ? "Active Provider" : "Activate OpenAI"}
            </Button>
          </div>
        </Card>

        {/* Local AI Card */}
        <Card
          variant={activeProvider === "local" ? "glow" : "default"}
          className="flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-600">
                  <Cpu size={20} />
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-text-primary">Local AI</h3>
                  <p className="text-[12px] text-text-muted font-mono">
                    {model || "Qwen3-4B (llama.cpp)"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                <Badge variant={activeProvider === "local" ? "success" : "default"}>
                  {activeProvider === "local" ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>

            <ul className="space-y-2 text-[13px] text-text-secondary">
              <li className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-brand flex-shrink-0" />
                Self-hosted response generation
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-brand flex-shrink-0" />
                OpenAI-compatible inference server (<code className="font-mono text-[12px]">/v1</code>)
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-brand flex-shrink-0" />
                No per-token generation charges
              </li>
            </ul>
          </div>

          <div className="pt-2 border-t border-border-faint flex items-center justify-between">
            <span className="text-[12px] text-text-muted">
              {aiProviderConfig?.localAiLastLatencyMs != null
                ? `Last latency: ${aiProviderConfig.localAiLastLatencyMs} ms`
                : "Test connection before activating"}
            </span>
            <Button
              variant={activeProvider === "local" ? "secondary" : "primary"}
              size="sm"
              disabled={activeProvider === "local" || isActivating !== null}
              onClick={() => handleActivateProvider("local")}
            >
              {isActivating === "local" ? "Activating..." : activeProvider === "local" ? "Active Provider" : "Activate Local AI"}
            </Button>
          </div>
        </Card>
      </div>

      {/* Local AI Configuration & Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between border-b border-border-faint pb-4">
            <div className="flex items-center gap-2.5">
              <Server size={18} className="text-brand" />
              <div>
                <h3 className="text-[15px] font-bold text-text-primary">Local AI Server Configuration</h3>
                <p className="text-[12px] text-text-muted">
                  Defaults are tuned for CPU-based Qwen3-4B inference on llama.cpp (4096 context).
                </p>
              </div>
            </div>
            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-[12px] font-bold text-text-secondary">
                Server Base URL
              </label>
              <input
                type="url"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="http://127.0.0.1:8080/v1"
                className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border-faint text-[13px] font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
              <p className="text-[11px] text-text-muted">
                Local dev: <code className="font-mono">http://127.0.0.1:8080/v1</code>. Production backends require an approved HTTPS endpoint.
              </p>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-[12px] font-bold text-text-secondary">
                  Model Identifier
                </label>
                <button
                  type="button"
                  onClick={handleDiscoverModels}
                  disabled={isDiscoveringModels}
                  className="text-[12px] font-semibold text-brand hover:underline flex items-center gap-1 disabled:opacity-50"
                >
                  <Search size={12} />
                  {isDiscoveringModels ? "Discovering..." : "Discover Models"}
                </button>
              </div>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Click Discover Models or enter model ID"
                className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border-faint text-[13px] font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
              {discoveredModels.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {discoveredModels.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setModel(m)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                        model === m
                          ? "bg-brand/15 border-brand text-brand font-bold"
                          : "bg-bg border-border-faint text-text-secondary hover:border-border-strong"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-[12px] font-bold text-text-secondary">
                  Optional API Authentication Key
                </label>
                {aiProviderConfig?.hasLocalAiApiKey && !clearSavedKey && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-brand">Key stored (encrypted)</span>
                    <button
                      type="button"
                      onClick={() => setClearSavedKey(true)}
                      className="text-[11px] text-danger hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                )}
                {clearSavedKey && (
                  <span className="text-[11px] text-warn font-semibold">Saved key will be removed on save</span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showApiKey ? "text" : "password"}
                  value={apiKeyInput}
                  onChange={(e) => {
                    setApiKeyInput(e.target.value);
                    if (e.target.value) setClearSavedKey(false);
                  }}
                  placeholder={
                    aiProviderConfig?.hasLocalAiApiKey && !clearSavedKey
                      ? "•••••••••••••••• (leave blank to keep existing key)"
                      : "Optional — leave blank if llama.cpp has no API key"
                  }
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-bg border border-border-faint text-[13px] font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                  aria-label="Toggle API key visibility"
                >
                  {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text-secondary">
                Temperature (0 – 2)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="2"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-bg border border-border-faint text-[13px] font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text-secondary">
                Maximum Output Tokens
              </label>
              <input
                type="number"
                step="16"
                min="32"
                max="4096"
                value={maxTokens}
                onChange={(e) => setMaxTokens(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-bg border border-border-faint text-[13px] font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
              <p className="text-[11px] text-text-muted">
                For faster, concise replies, try 128 tokens. Raise it if answers are cut off; this limits reply length, not model processing speed.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text-secondary">
                Request Timeout (seconds)
              </label>
              <input
                type="number"
                min="5"
                max="300"
                value={timeoutSec}
                onChange={(e) => setTimeoutSec(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-bg border border-border-faint text-[13px] font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text-secondary">
                Context Window Limit (tokens)
              </label>
              <input
                type="number"
                step="256"
                min="1024"
                max="32768"
                value={contextWindow}
                onChange={(e) => setContextWindow(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-bg border border-border-faint text-[13px] font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleTestConnection}
              disabled={isTestingAiConnection}
            >
              <RefreshCw size={14} className={isTestingAiConnection ? "animate-spin" : ""} />
              {isTestingAiConnection ? "Testing..." : "Test Connection"}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleDiscoverModels}
              disabled={isDiscoveringModels}
            >
              <Search size={14} />
              {isDiscoveringModels ? "Discovering..." : "Discover Models"}
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveConfig}
              disabled={isSaving}
            >
              <Save size={14} />
              {isSaving ? "Saving..." : "Save Configuration"}
            </Button>
          </div>
        </Card>

        {/* Right Column: Diagnostics & Test Response */}
        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="flex items-center gap-2 text-[14px] font-bold text-text-primary">
              <Activity size={16} className="text-brand" />
              Connection Diagnostics
            </div>

            <div className="space-y-2.5 text-[12px]">
              <div className="flex items-center justify-between py-1.5 border-b border-border-faint">
                <span className="text-text-muted">Status</span>
                <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-border-faint">
                <span className="text-text-muted">Selected Model</span>
                <span className="font-mono text-text-primary truncate max-w-[160px]">
                  {model || "None"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-border-faint">
                <span className="text-text-muted">Latency</span>
                <span className="font-mono text-text-primary">
                  {aiProviderConfig?.localAiLastLatencyMs != null
                    ? `${aiProviderConfig.localAiLastLatencyMs} ms`
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-text-muted flex items-center gap-1">
                  <Clock size={12} /> Last Checked
                </span>
                <span className="text-text-secondary">
                  {aiProviderConfig?.localAiLastTestedAt
                    ? new Date(aiProviderConfig.localAiLastTestedAt).toLocaleString()
                    : "Never"}
                </span>
              </div>
            </div>

            {aiProviderConfig?.localAiLastError && (
              <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 flex items-start gap-2 text-[12px] text-danger">
                <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                <span>{aiProviderConfig.localAiLastError}</span>
              </div>
            )}
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center gap-2 text-[14px] font-bold text-text-primary">
              <Send size={15} className="text-brand" />
              Test AI Response
            </div>
            <p className="text-[12px] text-text-muted">
              Runs a safe, isolated test generation against your Local AI server. Never sends customer messages or triggers Help Desk actions.
            </p>
            <textarea
              rows={3}
              value={testPrompt}
              onChange={(e) => setTestPrompt(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-bg border border-border-faint text-[12px] text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30 resize-none"
            />
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={handleTestResponse}
              disabled={isTestingAiResponse}
            >
              <Send size={13} />
              {isTestingAiResponse ? "Generating..." : "Test AI Response"}
            </Button>

            {testResult && (
              <div className="p-3 rounded-xl bg-bg border border-border-faint space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-text-muted font-mono">
                  <span className="truncate">{testResult.modelUsed}</span>
                  <span>{testResult.latencyMs} ms</span>
                </div>
                <p className="text-[12px] text-text-primary whitespace-pre-wrap leading-relaxed">
                  {testResult.reply}
                </p>
              </div>
            )}
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center gap-2 text-[13px] font-bold text-text-primary">
              <ShieldCheck size={15} className="text-brand" />
              Deployment Connectivity
            </div>
            <p className="text-[12px] text-text-muted leading-relaxed">
              In local development, the backend connects directly to <code className="font-mono">127.0.0.1:8080/v1</code>. When deployed on Railway, <code className="font-mono">127.0.0.1</code> refers to the Railway container—use an administrator-approved HTTPS tunnel or private inference endpoint.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
};
