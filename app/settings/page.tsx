"use client";

import { useState } from "react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { preferenceSelectors, usePreferencesStore } from "@/lib/store/preferences";
import { useBreathStore } from "@/lib/store/breath";
import { useAnchorStore } from "@/lib/store/anchors";
import { useTodoStore } from "@/lib/store/todos";
import { STORAGE_DB_NAME, STORAGE_NAMESPACE } from "@/lib/storage";

const themeOptions = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const motionReduced = usePreferencesStore(preferenceSelectors.motionReduced);
  const hapticsEnabled = usePreferencesStore(preferenceSelectors.hapticsEnabled);
  const soundsEnabled = usePreferencesStore(preferenceSelectors.soundsEnabled);
  const setMotionReduced = usePreferencesStore((state) => state.setMotionReduced);
  const setHapticsEnabled = usePreferencesStore((state) => state.setHapticsEnabled);
  const setSoundsEnabled = usePreferencesStore((state) => state.setSoundsEnabled);

  const [exporting, setExporting] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleExport = () => {
    if (typeof window === "undefined") return;
    setExporting(true);
    setFeedback(null);

    try {
      const snapshot: Record<string, unknown> = { generatedAt: new Date().toISOString() };
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (!key || !key.startsWith(`${STORAGE_NAMESPACE}:`)) continue;
        try {
          const raw = window.localStorage.getItem(key);
          snapshot[key.replace(`${STORAGE_NAMESPACE}:`, "")] = raw ? JSON.parse(raw) : null;
        } catch (error) {
          snapshot[key.replace(`${STORAGE_NAMESPACE}:`, "")] = { error: "unreadable" };
        }
      }

      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `shield-your-peace-export-${Date.now()}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setFeedback("Data exported successfully.");
    } catch (error) {
      console.error("export failed", error);
      setFeedback("Export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const handleClearData = async () => {
    if (typeof window === "undefined") return;
    const confirmed = window.confirm("This will remove all local data. Continue?");
    if (!confirmed) return;

    setClearing(true);
    setFeedback(null);

    try {
      await Promise.all([
        useBreathStore.persist?.clearStorage?.() ?? Promise.resolve(),
        useAnchorStore.persist?.clearStorage?.() ?? Promise.resolve(),
        useTodoStore.persist?.clearStorage?.() ?? Promise.resolve(),
        usePreferencesStore.persist?.clearStorage?.() ?? Promise.resolve(),
      ]);

      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(`${STORAGE_NAMESPACE}:`)) {
          window.localStorage.removeItem(key);
        }
      }

      if (typeof indexedDB !== "undefined") {
        try {
          indexedDB.deleteDatabase(STORAGE_DB_NAME);
        } catch (error) {
          console.warn("failed to delete indexedDB", error);
        }
      }

      window.location.reload();
    } catch (error) {
      console.error("clear data failed", error);
      setFeedback("Failed to clear data. Please refresh and try again.");
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="max-w-2xl text-muted-foreground">
          Personalize preferences and review how data lives on your device. Everything stays local unless you export it.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
            <CardDescription>Adjust the way animations, feedback, and sounds behave.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 text-sm">
            <ToggleRow
              id="pref-motion"
              label="Reduce motion"
              description="Use still states instead of animated cues."
              checked={motionReduced}
              onChange={setMotionReduced}
            />
            <ToggleRow
              id="pref-haptics"
              label="Haptic feedback"
              description="Pulse on key transitions when supported."
              checked={hapticsEnabled}
              onChange={setHapticsEnabled}
            />
            <ToggleRow
              id="pref-sounds"
              label="Session sounds"
              description="Audio cues (coming soon)"
              checked={soundsEnabled}
              onChange={setSoundsEnabled}
              disabled
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Theme</CardTitle>
            <CardDescription>Choose the palette that feels right for the moment.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {themeOptions.map((option) => (
              <Button
                key={option.value}
                type="button"
                variant={theme === option.value ? "secondary" : "outline"}
                onClick={() => setTheme(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Privacy & storage</CardTitle>
          <CardDescription>Shield Your Peace keeps data on this device unless you choose to export it.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>
            Breath sessions, anchors, and Today lists are saved locally so you can stay in guest mode. Export creates a
            JSON file you can keep elsewhere. Delete wipes the local cache and reloads to a fresh state.
          </p>
          {feedback ? <p className="text-xs text-primary">{feedback}</p> : null}
        </CardContent>
        <div className="flex flex-wrap gap-3 border-t border-border/60 bg-muted/10 p-4">
          <Button type="button" variant="outline" onClick={handleExport} disabled={exporting}>
            {exporting ? "Preparing…" : "Export data"}
          </Button>
          <Button type="button" variant="destructive" onClick={handleClearData} disabled={clearing}>
            {clearing ? "Clearing…" : "Delete local data"}
          </Button>
        </div>
      </Card>
    </div>
  );
}

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}

function ToggleRow({ id, label, description, checked, disabled, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={(value) => onChange(Boolean(value))}
        disabled={disabled}
      />
    </div>
  );
}
