import PageTitle from "../../../shared/components/PageTitle";
import KeyboardArrowLeftIcon from "@mui/icons-material/KeyboardArrowLeft";
import { Button, Link as MuiLink, Paper, Stack, Typography } from "@mui/material";
import { useRef } from "react";
import { Link, useLocation, useParams } from "react-router";
import ErrorHandler from "../../../components/Utils/Error/ErrorHandler";
import LogoLoader from "../../../components/Utils/LogoLoader";
import PropertyDisplay from "../../../components/Utils/PropertyDisplay";
import ProblemStatusChip from "../components/ProblemStatusChip";
import { useVehicle } from "../../vehicles/api/vehicleQueries";
import { formatDateOnly } from "../../vehicles/components/vehicleForm";
import { useProblem } from "../api/problemQueries";
import ProblemActions from "../components/ProblemActions";
import ProblemAnalysisForm from "../components/ProblemAnalysisForm";
import ProblemAnalysisView from "../components/ProblemAnalysisView";
import { originFromState } from "../types/problemOrigin";

const TITLE_MAX = 50;

/** Titre de page : la description courte du problème, pour distinguer les onglets et l'historique. */
const problemTitle = (description: string) =>
  `Problème : ${description.length > TITLE_MAX ? `${description.slice(0, TITLE_MAX).trimEnd()}…` : description}`;

export default function ProblemDetailPage() {
  const { problemId = "" } = useParams();
  const origin = originFromState(useLocation().state);
  const problem = useProblem(problemId);
  const vehicle = useVehicle(problem.data?.vehicleId ?? "");
  const analysisRef = useRef<HTMLDivElement>(null);

  if (problem.isLoading) return <LogoLoader />;
  if (problem.isError || !problem.data)
    return <ErrorHandler error={problem.error} custom404Render={<Typography marginY={2}>Problème introuvable.</Typography>} />;

  const data = problem.data;
  const goToAnalysis = () => {
    analysisRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    analysisRef.current?.querySelector<HTMLElement>("[role=combobox], input, textarea")?.focus();
  };

  return (
    <Stack gap={2} marginY={2}>
      <div>
        <Button component={Link} to={origin.to} startIcon={<KeyboardArrowLeftIcon />}>
          {origin.label}
        </Button>
      </div>
      <Paper sx={{ padding: 2 }}>
        <PageTitle marginBottom={1}>{problemTitle(data.description)}</PageTitle>
        <PropertyDisplay
          title="Véhicule"
          content={
            <MuiLink component={Link} to={`/vehicles/${data.vehicleId}`}>
              {vehicle.data?.licensePlate ?? "Voir le véhicule"}
            </MuiLink>
          }
        />
        <PropertyDisplay title="Date" content={formatDateOnly(data.date)} />
        <PropertyDisplay title="Description" content={data.description} />
        <PropertyDisplay title="Auteur" content={data.author} />
        <PropertyDisplay title="Statut" content={<ProblemStatusChip status={data.status} />} />
        {data.status === "Reported" && !data.analysis && (
          <Button variant="contained" sx={{ marginTop: 2 }} onClick={goToAnalysis}>
            Analyser
          </Button>
        )}
      </Paper>
      {data.analysis ? (
        <ProblemAnalysisView analysis={data.analysis} />
      ) : (
        <div ref={analysisRef}>
          <ProblemAnalysisForm problemId={data.id} vehicleId={data.vehicleId} />
        </div>
      )}
      <ProblemActions problem={data} />
    </Stack>
  );
}
