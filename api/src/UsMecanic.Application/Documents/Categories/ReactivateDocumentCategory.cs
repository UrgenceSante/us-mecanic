using UsMecanic.Domain.Common;
using UsMecanic.Domain.Documents;

namespace UsMecanic.Application.Documents.Categories;

/// <summary>
/// Réactive une catégorie précédemment désactivé(e), de nouveau proposé(e) pour les nouvelles saisies. Idempotent : sans effet si déjà actif.
/// </summary>
public sealed class ReactivateDocumentCategory(IDocumentCategoryRepository repository)
{
    public async Task<Result<DocumentCategoryDto>> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var documentCategory = await repository.GetByIdAsync(id, cancellationToken);
        if (documentCategory is null)
        {
            return Result<DocumentCategoryDto>.Failure(DocumentCategoryErrors.NotFound);
        }

        documentCategory.Reactivate();
        await repository.SaveChangesAsync(cancellationToken);
        return Result<DocumentCategoryDto>.Success(DocumentCategoryDto.From(documentCategory));
    }
}
