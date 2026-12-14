import { useState } from "react";
import { Button, Stack, Typography } from "@mui/material";
import DeviceSettingsForm from "./DeviceSettingsForm";
import {
  DEFAULT_SETTINGS,
  isSettingsValid,
  type PushSettings,
  type PushSubscriptionInfo,
} from "../types/push";

interface DevicePanelProps {
  /** Abonnement actuel de l'appareil, null s'il n'est pas activé. */
  subscription: PushSubscriptionInfo | null;
  busy: boolean;
  onActivate: (settings: PushSettings) => void;
  onSave: (settings: PushSettings) => void;
  onDeactivate: () => void;
  onTest: () => void;
}

function settingsOf(subscription: PushSubscriptionInfo | null): PushSettings {
  if (!subscription) return DEFAULT_SETTINGS;
  return {
    label: subscription.label ?? "",
    eventTypes: subscription.eventTypes,
    companyIds: subscription.companyIds,
  };
}

/** Activation, réglages, test et désactivation des notifications sur l'appareil courant. */
export default function DevicePanel({
  subscription,
  busy,
  onActivate,
  onSave,
  onDeactivate,
  onTest,
}: DevicePanelProps) {
  const [settings, setSettings] = useState<PushSettings>(() =>
    settingsOf(subscription),
  );
  const [selecting, setSelecting] = useState(
    () => (subscription?.companyIds.length ?? 0) > 0,
  );
  const valid = isSettingsValid(settings, selecting);

  return (
    <Stack gap={2}>
      <Typography color="text.secondary">
        {subscription
          ? "Les notifications sont activées sur cet appareil."
          : "Les notifications ne sont pas activées sur cet appareil."}
      </Typography>
      <DeviceSettingsForm
        value={settings}
        onChange={setSettings}
        selecting={selecting}
        onSelectingChange={setSelecting}
      />
      <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
        {subscription ? (
          <>
            <Button
              variant="contained"
              disabled={busy || !valid}
              onClick={() => onSave(settings)}
            >
              Enregistrer
            </Button>
            <Button variant="outlined" disabled={busy} onClick={onTest}>
              Envoyer une notification de test
            </Button>
            <Button color="error" disabled={busy} onClick={onDeactivate}>
              Désactiver sur cet appareil
            </Button>
          </>
        ) : (
          <Button
            variant="contained"
            disabled={busy || !valid}
            onClick={() => onActivate(settings)}
          >
            Activer sur cet appareil
          </Button>
        )}
      </Stack>
    </Stack>
  );
}
