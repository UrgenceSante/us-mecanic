using UsMecanic.Domain.Common;
using UsMecanic.Domain.Deadlines;

namespace UsMecanic.Application.Deadlines;

/// <summary>
/// Réactive un type précédemment désactivé(e), de nouveau proposé(e) pour les nouvelles saisies. Idempotent : sans effet si déjà actif.
/// </summary>
public sealed class ReactivateDeadlineType(IDeadlineTypeRepository repository)
{
    public async Task<Result<DeadlineTypeDto>> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var type = await repository.GetByIdAsync(id, cancellationToken);
        if (type is null)
        {
            return Result<DeadlineTypeDto>.Failure(DeadlineTypeErrors.NotFound);
        }

        type.Reactivate();
        await repository.SaveChangesAsync(cancellationToken);
        return Result<DeadlineTypeDto>.Success(DeadlineTypeDto.From(type));
    }
}
