using UsMecanic.Domain.Common;
using UsMecanic.Domain.Vehicles;

namespace UsMecanic.Application.Vehicles.Types;

/// <summary>
/// Réactive un type précédemment désactivé(e), de nouveau proposé(e) pour les nouvelles saisies. Idempotent : sans effet si déjà actif.
/// </summary>
public sealed class ReactivateVehicleType(IVehicleTypeRepository repository)
{
    public async Task<Result<VehicleTypeDto>> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var vehicleType = await repository.GetByIdAsync(id, cancellationToken);
        if (vehicleType is null)
        {
            return Result<VehicleTypeDto>.Failure(VehicleTypeErrors.NotFound);
        }

        vehicleType.Reactivate();
        await repository.SaveChangesAsync(cancellationToken);
        return Result<VehicleTypeDto>.Success(VehicleTypeDto.From(vehicleType));
    }
}
