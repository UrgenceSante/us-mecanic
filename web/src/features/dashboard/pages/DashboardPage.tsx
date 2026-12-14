import PageTitle from "../../../shared/components/PageTitle";
import TabPanel from "../../../shared/components/TabPanel";
import { tabId, tabPanelId } from "../../../shared/components/tabIds";
import { Stack, Tab, Tabs } from "@mui/material";
import { useState } from "react";
import DashboardProblems from "../../issues/components/DashboardProblems";
import DashboardDeadlines from "../components/DashboardDeadlines";

type DashboardView = "deadlines" | "problems";

const idPrefix = "dashboard";

export default function DashboardPage() {
  const [view, setView] = useState<DashboardView>("deadlines");
  return (
    <Stack gap={2}>
      <PageTitle>Tableau de bord</PageTitle>
      <Tabs value={view} onChange={(_, v: DashboardView) => setView(v)} aria-label="Vues du tableau de bord">
        <Tab value="deadlines" label="Échéances" id={tabId(idPrefix, "deadlines")} aria-controls={tabPanelId(idPrefix, "deadlines")} />
        <Tab value="problems" label="Problèmes" id={tabId(idPrefix, "problems")} aria-controls={tabPanelId(idPrefix, "problems")} />
      </Tabs>
      <TabPanel idPrefix={idPrefix} value="deadlines" current={view}>
        <DashboardDeadlines />
      </TabPanel>
      <TabPanel idPrefix={idPrefix} value="problems" current={view}>
        <DashboardProblems />
      </TabPanel>
    </Stack>
  );
}
