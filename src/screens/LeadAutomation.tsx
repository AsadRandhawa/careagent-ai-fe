import * as React from "react";
import { SectionHeader } from "../components/SectionHeader";
import { Card } from "../components/Card";
import { Button } from "../components/ui/Button";
import { Toggle } from "../components/ui/Toggle";
import { Spinner } from "../components/ui/AtomsMisc";
import { useToast } from "../components/ToastProvider";
import { useAppStore } from "../store";
import { Save, Clock, ShieldCheck, Sparkles } from "lucide-react";

const getApiUrl = () =>
  (import.meta as any).env.VITE_API_URL || "https://careagent-ai-be-production.up.railway.app";

export const LeadAutomation = () => {
  const { token } = useAppStore();
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [config, setConfig] = React.useState<any>({
    qualificationEnabled: true,
    followUpsEnabled: false,
    channels: { whatsapp: false, facebook: false, instagram: false, website: false, gmail: false },
    firstDelayHours: 6,
    secondDelayHours: 18,
    thirdDelayHours: 42,
    lostAfterHours: 66,
    maxAttempts: 3,
    qualificationCriteria: "",
    eliminationCriteria: "",
    followUpTone: "",
    operatingHours: "9:00 AM - 5:00 PM",
    timezone: "Asia/Karachi",
    cooldownHours: 24,
    maxCyclesPerWindow: 2,
    humanTakeoverPauses: true,
    whatsappTemplateName: "",
    whatsappTemplateLang: "en_US",
  });

  React.useEffect(() => {
    if (!token) return;
    fetch(`${getApiUrl()}/api/user/lead-automation`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setConfig(data);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${getApiUrl()}/api/user/lead-automation`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(config),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to save settings");
      setConfig(json);
      toast("Lead automation settings saved.", "success");
    } catch (err: any) {
      toast(err.message || "Failed to save settings", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[300px]">
        <Spinner size={24} className="text-brand" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-[1060px] mx-auto space-y-6">
      <SectionHeader
        title="Lead Automation"
        subtitle="Configure AI lead qualification, automated follow-up timing, and per-channel messaging compliance."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <div className="flex items-center gap-2 text-[14px] font-bold text-text-primary">
            <Sparkles size={16} className="text-brand" />
            Qualification &amp; Automation
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-bg border border-border-faint">
            <div>
              <div className="text-[13px] font-bold text-text-primary">Enable AI Lead Qualification</div>
              <div className="text-[11px] text-text-muted">Analyze conversations using your selected AI provider.</div>
            </div>
            <Toggle
              checked={!!config.qualificationEnabled}
              onChange={(v) => setConfig({ ...config, qualificationEnabled: v })}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-bg border border-border-faint">
            <div>
              <div className="text-[13px] font-bold text-text-primary">Enable Automated Follow-ups</div>
              <div className="text-[11px] text-text-muted">Opt-in: sends up to 3 follow-ups to unresponsive leads.</div>
            </div>
            <Toggle
              checked={!!config.followUpsEnabled}
              onChange={(v) => setConfig({ ...config, followUpsEnabled: v })}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-bg border border-border-faint">
            <div>
              <div className="text-[13px] font-bold text-text-primary">Pause on Human Takeover</div>
              <div className="text-[11px] text-text-muted">Stop automated follow-ups when an operator takes over.</div>
            </div>
            <Toggle
              checked={!!config.humanTakeoverPauses}
              onChange={(v) => setConfig({ ...config, humanTakeoverPauses: v })}
            />
          </div>

          <div className="space-y-2 pt-2">
            <div className="text-[12px] font-bold text-text-secondary">Enabled Channels</div>
            <div className="grid grid-cols-2 gap-2">
              {(["whatsapp", "facebook", "instagram", "website"] as const).map((ch) => (
                <label
                  key={ch}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-bg border border-border-faint text-[12px] capitalize"
                >
                  <span className="font-semibold text-text-primary">{ch}</span>
                  <Toggle
                    checked={!!config.channels?.[ch]}
                    onChange={(v) =>
                      setConfig({ ...config, channels: { ...config.channels, [ch]: v } })
                    }
                  />
                </label>
              ))}
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center gap-2 text-[14px] font-bold text-text-primary">
            <Clock size={16} className="text-brand" />
            Follow-up Schedule (Hours from Initial Message)
          </div>
          <p className="text-[12px] text-text-muted">
            Sequence must send 2 follow-ups within 24h, the 3rd after 24h, and mark Lost after the final wait.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">1st Follow-up (hrs)</label>
              <input
                type="number"
                value={config.firstDelayHours}
                onChange={(e) => setConfig({ ...config, firstDelayHours: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-bg border border-border-faint text-[13px] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">2nd Follow-up (hrs)</label>
              <input
                type="number"
                value={config.secondDelayHours}
                onChange={(e) => setConfig({ ...config, secondDelayHours: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-bg border border-border-faint text-[13px] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">3rd Follow-up (hrs)</label>
              <input
                type="number"
                value={config.thirdDelayHours}
                onChange={(e) => setConfig({ ...config, thirdDelayHours: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-bg border border-border-faint text-[13px] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Mark Lost After (hrs)</label>
              <input
                type="number"
                value={config.lostAfterHours}
                onChange={(e) => setConfig({ ...config, lostAfterHours: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-bg border border-border-faint text-[13px] font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Cooldown (hrs)</label>
              <input
                type="number"
                value={config.cooldownHours}
                onChange={(e) => setConfig({ ...config, cooldownHours: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-bg border border-border-faint text-[13px] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Timezone</label>
              <input
                type="text"
                value={config.timezone}
                onChange={(e) => setConfig({ ...config, timezone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-bg border border-border-faint text-[13px] font-mono"
              />
            </div>
          </div>
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center gap-2 text-[14px] font-bold text-text-primary">
          <ShieldCheck size={16} className="text-brand" />
          Qualification Criteria &amp; Follow-up Tone
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12px] font-bold text-text-secondary mb-1">Qualification Criteria</label>
            <textarea
              rows={3}
              value={config.qualificationCriteria}
              onChange={(e) => setConfig({ ...config, qualificationCriteria: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-bg border border-border-faint text-[12px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-text-secondary mb-1">Elimination Criteria</label>
            <textarea
              rows={3}
              value={config.eliminationCriteria}
              onChange={(e) => setConfig({ ...config, eliminationCriteria: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-bg border border-border-faint text-[12px]"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
            <Save size={14} />
            {saving ? "Saving..." : "Save Lead Automation Settings"}
          </Button>
        </div>
      </Card>
    </div>
  );
};
