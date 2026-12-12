using UsMecanic.Domain.Common;
using UsMecanic.Domain.Costs;

namespace UsMecanic.Application.Costs.ExpenseCategories;

/// <summary>
/// Réactive une catégorie précédemment désactivé(e), de nouveau proposé(e) pour les nouvelles saisies. Idempotent : sans effet si déjà actif.
/// </summary>
public sealed class ReactivateExpenseCategory(IExpenseCategoryRepository repository)
{
    public async Task<Result<ExpenseCategoryDto>> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var expenseCategory = await repository.GetByIdAsync(id, cancellationToken);
        if (expenseCategory is null)
        {
            return Result<ExpenseCategoryDto>.Failure(ExpenseCategoryErrors.NotFound);
        }

        expenseCategory.Reactivate();
        await repository.SaveChangesAsync(cancellationToken);
        return Result<ExpenseCategoryDto>.Success(ExpenseCategoryDto.From(expenseCategory));
    }
}
