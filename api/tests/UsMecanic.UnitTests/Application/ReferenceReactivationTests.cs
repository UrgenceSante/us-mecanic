using UsMecanic.Application.Companies;
using UsMecanic.Application.Costs.ExpenseCategories;
using UsMecanic.Application.Deadlines;
using UsMecanic.Application.Documents.Categories;
using UsMecanic.Application.Maintenance.Garages;
using UsMecanic.Application.Problems.References;
using UsMecanic.Application.Vehicles.Types;
using UsMecanic.Domain.Companies;
using UsMecanic.Domain.Costs;
using UsMecanic.Domain.Deadlines;
using UsMecanic.Domain.Documents;
using UsMecanic.Domain.Maintenance;
using UsMecanic.Domain.Problems;
using UsMecanic.Domain.Vehicles;
using UsMecanic.UnitTests.TestDoubles;

namespace UsMecanic.UnitTests.Application;

/// <summary>Réactivation d'une valeur désactivée : rend la valeur active, est idempotente, échoue si elle est inconnue.</summary>
public class ReferenceReactivationTests
{
    private static readonly CancellationToken Ct = CancellationToken.None;

    [Fact]
    public async Task Reactive_une_societe()
    {
        var repository = new InMemoryCompanyRepository();
        var item = repository.Seed("Ambulances Sud", active: false);
        var useCase = new ReactivateCompany(repository);

        var result = await useCase.ExecuteAsync(item.Id, Ct);
        var again = await useCase.ExecuteAsync(item.Id, Ct);

        Assert.True(result.Value.IsActive);
        Assert.True(again.Value.IsActive);
        Assert.Equal(CompanyErrors.NotFound, (await useCase.ExecuteAsync(Guid.NewGuid(), Ct)).Error);
    }

    [Fact]
    public async Task Reactive_un_garage()
    {
        var repository = new InMemoryGarageRepository();
        var item = repository.Seed("Garage Martin", active: false);
        var useCase = new ReactivateGarage(repository);

        var result = await useCase.ExecuteAsync(item.Id, Ct);

        Assert.True(result.Value.IsActive);
        Assert.Equal(GarageErrors.NotFound, (await useCase.ExecuteAsync(Guid.NewGuid(), Ct)).Error);
    }

    [Fact]
    public async Task Reactive_un_type_de_vehicule()
    {
        var repository = new InMemoryVehicleTypeRepository();
        var item = repository.Seed("VSL", active: false);
        var useCase = new ReactivateVehicleType(repository);

        var result = await useCase.ExecuteAsync(item.Id, Ct);

        Assert.True(result.Value.IsActive);
        Assert.Equal(VehicleTypeErrors.NotFound, (await useCase.ExecuteAsync(Guid.NewGuid(), Ct)).Error);
    }

    [Fact]
    public async Task Reactive_un_type_d_echeance()
    {
        var repository = new InMemoryDeadlineTypeRepository();
        var item = repository.Seed("Contrôle technique", active: false);
        var useCase = new ReactivateDeadlineType(repository);

        var result = await useCase.ExecuteAsync(item.Id, Ct);

        Assert.True(result.Value.IsActive);
        Assert.Equal(DeadlineTypeErrors.NotFound, (await useCase.ExecuteAsync(Guid.NewGuid(), Ct)).Error);
    }

    [Fact]
    public async Task Reactive_une_categorie_de_depense()
    {
        var repository = new InMemoryExpenseCategoryRepository();
        var item = repository.Seed("Carburant", active: false);
        var useCase = new ReactivateExpenseCategory(repository);

        var result = await useCase.ExecuteAsync(item.Id, Ct);

        Assert.True(result.Value.IsActive);
        Assert.Equal(ExpenseCategoryErrors.NotFound, (await useCase.ExecuteAsync(Guid.NewGuid(), Ct)).Error);
    }

    [Fact]
    public async Task Reactive_une_categorie_de_document()
    {
        var repository = new InMemoryDocumentCategoryRepository();
        var item = repository.Seed("Assurance", active: false);
        var useCase = new ReactivateDocumentCategory(repository);

        var result = await useCase.ExecuteAsync(item.Id, Ct);

        Assert.True(result.Value.IsActive);
        Assert.Equal(DocumentCategoryErrors.NotFound, (await useCase.ExecuteAsync(Guid.NewGuid(), Ct)).Error);
    }

    [Fact]
    public async Task Reactive_une_valeur_de_referentiel_de_probleme()
    {
        var repository = new InMemoryProblemReferenceRepository<ProblemNature>();
        var item = repository.Seed("Mécanique", active: false);
        var useCase = new ReactivateProblemReference<ProblemNature>(repository);

        var result = await useCase.ExecuteAsync(item.Id, Ct);

        Assert.True(result.Value.IsActive);
        Assert.Equal(ProblemReferenceErrors.NotFound(ProblemNature.Definition), (await useCase.ExecuteAsync(Guid.NewGuid(), Ct)).Error);
    }
}
