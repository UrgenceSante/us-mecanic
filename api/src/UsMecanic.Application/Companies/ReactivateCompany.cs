using UsMecanic.Domain.Common;
using UsMecanic.Domain.Companies;

namespace UsMecanic.Application.Companies;

/// <summary>
/// Réactive une société précédemment désactivé(e), de nouveau proposé(e) pour les nouvelles saisies. Idempotent : sans effet si déjà actif.
/// </summary>
public sealed class ReactivateCompany(ICompanyRepository repository)
{
    public async Task<Result<CompanyDto>> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var company = await repository.GetByIdAsync(id, cancellationToken);
        if (company is null)
        {
            return Result<CompanyDto>.Failure(CompanyErrors.NotFound);
        }

        company.Reactivate();
        await repository.SaveChangesAsync(cancellationToken);
        return Result<CompanyDto>.Success(CompanyDto.From(company));
    }
}
