import { Box, Card, CardActionArea, CardContent, Stack, Typography } from "@mui/material";
import { Link } from "react-router";
import PageTitle from "../../../shared/components/PageTitle";
import { adminNavItems } from "../../../pages/layout/navigationConfig";

/** Ce que fait chaque page d'administration, indexé par route. */
const descriptions: Record<string, string> = {
  "/vehicle-types": "Les catégories de véhicules du parc (ambulance, VSL, funéraire, PSL…).",
  "/deadline-types": "Les échéances à suivre (contrôle technique, révision…) et leurs seuils d'alerte.",
  "/companies": "Les sociétés propriétaires, utilisatrices ou locataires des véhicules.",
  "/garages": "Les garages proposés pour les interventions d'entretien.",
  "/expense-categories": "Les catégories pour classer les dépenses des véhicules.",
  "/document-categories": "Les catégories pour classer les documents joints aux véhicules.",
  "/problem-references": "Natures, éléments, acteurs, types d'action et contraintes des problèmes.",
  "/notification-subscriptions": "Les appareils abonnés aux notifications push : liste et suppression.",
};

/** Accueil de l'administration : une carte par référentiel ou page de réglage. */
export default function AdminHomePage() {
  return (
    <Stack gap={2} marginY={2}>
      <PageTitle>Administration</PageTitle>
      <Box
        component="ul"
        sx={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" } }}
      >
        {adminNavItems.map((item) => (
          <li key={item.to}>
            <Card variant="outlined" sx={{ height: "100%" }}>
              <CardActionArea component={Link} to={item.to} sx={{ height: "100%", minHeight: 44 }}>
                <CardContent>
                  <Typography variant="h6" component="h2">
                    {item.label}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {descriptions[item.to]}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </li>
        ))}
      </Box>
    </Stack>
  );
}
