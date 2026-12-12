import BlockIcon from "@mui/icons-material/Block";
import EditIcon from "@mui/icons-material/Edit";
import { IconButton, Stack, Typography } from "@mui/material";
import ActiveStatusChip from "../../../shared/components/ActiveStatusChip";
import ReactivateButton from "../../../shared/components/ReactivateButton";
import ListCard from "../../../shared/components/ListCard";
import type { Company } from "../types/company";

interface Props {
  companies: Company[];
  deactivating: boolean;
  onRename: (company: Company) => void;
  onDeactivate: (company: Company) => void;
  reactivating: boolean;
  onReactivate: (company: Company) => void;
}

const touchTarget = { width: 44, height: 44 };

/** Rendu mobile : une société par carte. */
export default function CompanyCards({ companies, deactivating, onRename, onDeactivate, reactivating, onReactivate }: Props) {
  return (
    <Stack gap={1} role="list" aria-label="Sociétés" padding={1}>
      {companies.map((company) => (
        <ListCard key={company.id}>
          <Stack gap={0.5}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
              <Typography fontWeight="bold">{company.name}</Typography>
              <ActiveStatusChip isActive={company.isActive} feminine />
            </Stack>
            <Stack direction="row" justifyContent="flex-end" flexWrap="nowrap">
              <IconButton sx={touchTarget} aria-label={`Renommer ${company.name}`} onClick={() => onRename(company)}>
                <EditIcon />
              </IconButton>
              {company.isActive && (
                <IconButton
                  sx={touchTarget}
                  aria-label={`Désactiver ${company.name}`}
                  disabled={deactivating}
                  onClick={() => onDeactivate(company)}
                >
                  <BlockIcon />
                </IconButton>
              )}
              {!company.isActive && (
                <ReactivateButton touch name={company.name} disabled={reactivating} onClick={() => onReactivate(company)} />
              )}
            </Stack>
          </Stack>
        </ListCard>
      ))}
      {companies.length === 0 && <Typography>Aucune société.</Typography>}
    </Stack>
  );
}
