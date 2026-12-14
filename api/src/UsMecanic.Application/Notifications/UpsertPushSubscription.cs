using UsMecanic.Application.Companies;
using UsMecanic.Domain.Common;
using UsMecanic.Domain.Notifications;

namespace UsMecanic.Application.Notifications;

/// <summary>
/// Crée l'abonnement d'un appareil ou met à jour celui qui porte le même endpoint (pas de doublon).
/// Refusé tant qu'aucune clé VAPID n'est configurée. Les sociétés filtrées doivent exister et être actives.
/// </summary>
public sealed class UpsertPushSubscription(
    IPushSubscriptionRepository repository,
    ICompanyRepository companies,
    PushOptions options,
    TimeProvider clock)
{
    public async Task<Result<PushSubscriptionUpsertResult>> ExecuteAsync(
        PushSubscriptionDetails details,
        string? userId,
        CancellationToken cancellationToken)
    {
        if (!options.IsEnabled)
        {
            return Result<PushSubscriptionUpsertResult>.Failure(PushSubscriptionErrors.Disabled);
        }

        var normalized = PushSubscription.Normalize(details);
        if (normalized.IsFailure)
        {
            return Result<PushSubscriptionUpsertResult>.Failure(normalized.Error!);
        }

        var companyError = await CheckCompaniesAsync(normalized.Value.CompanyIds!, cancellationToken);
        if (companyError is not null)
        {
            return Result<PushSubscriptionUpsertResult>.Failure(companyError);
        }

        var now = clock.GetUtcNow();
        var existing = await repository.GetByEndpointAsync(normalized.Value.Endpoint!, cancellationToken);
        var saved = existing is null
            ? PushSubscription.Create(normalized.Value, userId, now)
            : existing.Update(normalized.Value, userId, now);
        if (saved.IsFailure)
        {
            return Result<PushSubscriptionUpsertResult>.Failure(saved.Error!);
        }

        if (existing is null)
        {
            repository.Add(saved.Value);
        }

        await repository.SaveChangesAsync(cancellationToken);
        return Result<PushSubscriptionUpsertResult>.Success(
            new PushSubscriptionUpsertResult(PushSubscriptionDto.From(saved.Value), existing is null));
    }

    private async Task<DomainError?> CheckCompaniesAsync(IReadOnlyCollection<Guid> companyIds, CancellationToken cancellationToken)
    {
        foreach (var id in companyIds)
        {
            var company = await companies.GetByIdAsync(id, cancellationToken);
            if (company is null)
            {
                return Domain.Companies.CompanyErrors.Unknown;
            }

            var error = company.GetSelectionError();
            if (error is not null)
            {
                return error;
            }
        }

        return null;
    }
}
