using UsMecanic.Domain.Common;
using UsMecanic.Domain.Maintenance;

namespace UsMecanic.Application.Maintenance.Garages;

/// <summary>
/// Réactive un garage précédemment désactivé(e), de nouveau proposé(e) pour les nouvelles saisies. Idempotent : sans effet si déjà actif.
/// </summary>
public sealed class ReactivateGarage(IGarageRepository repository)
{
    public async Task<Result<GarageDto>> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var garage = await repository.GetByIdAsync(id, cancellationToken);
        if (garage is null)
        {
            return Result<GarageDto>.Failure(GarageErrors.NotFound);
        }

        garage.Reactivate();
        await repository.SaveChangesAsync(cancellationToken);
        return Result<GarageDto>.Success(GarageDto.From(garage));
    }
}
