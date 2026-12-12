using UsMecanic.Domain.Common;
using UsMecanic.Domain.Problems;

namespace UsMecanic.Application.Problems.References;

/// <summary>
/// Réactive une valeur d'un référentiel précédemment désactivé(e), de nouveau proposé(e) pour les nouvelles saisies. Idempotent : sans effet si déjà actif.
/// </summary>
public sealed class ReactivateProblemReference<T>(IProblemReferenceRepository<T> repository)
    where T : ProblemReference, IProblemReference<T>
{
    public async Task<Result<ProblemReferenceDto>> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var item = await repository.GetByIdAsync(id, cancellationToken);
        if (item is null)
        {
            return Result<ProblemReferenceDto>.Failure(ProblemReferenceErrors.NotFound(T.Definition));
        }

        item.Reactivate();
        await repository.SaveChangesAsync(cancellationToken);
        return Result<ProblemReferenceDto>.Success(ProblemReferenceDto.From(item));
    }
}
