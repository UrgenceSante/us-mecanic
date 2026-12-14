using Microsoft.Extensions.DependencyInjection;
using UsMecanic.Application.Companies;
using UsMecanic.Application.Costs.ExpenseCategories;
using UsMecanic.Application.Costs.Expenses;
using UsMecanic.Application.Costs.Loans;
using UsMecanic.Application.Costs.Summary;
using UsMecanic.Application.Dashboard;
using UsMecanic.Application.Deadlines;
using UsMecanic.Application.Documents;
using UsMecanic.Application.Documents.Categories;
using UsMecanic.Application.Maintenance.Garages;
using UsMecanic.Application.Maintenance.Interventions;
using UsMecanic.Application.Mileage;
using UsMecanic.Application.Notifications;
using UsMecanic.Application.Problems;
using UsMecanic.Application.Problems.References;
using UsMecanic.Application.Rentals;
using UsMecanic.Application.Vehicles;
using UsMecanic.Application.Vehicles.Import;
using UsMecanic.Application.Vehicles.Types;

namespace UsMecanic.Application;

public static class DependencyInjection
{
    /// <summary>Enregistre les cas d'usage de la couche Application.</summary>
    public static IServiceCollection AddApplication(this IServiceCollection services, string? businessTimeZoneId = null)
    {
        services.AddSingleton(TimeProvider.System);
        var zoneId = string.IsNullOrWhiteSpace(businessTimeZoneId) ? BusinessCalendar.DefaultTimeZoneId : businessTimeZoneId;
        var zone = TimeZoneInfo.FindSystemTimeZoneById(zoneId);
        services.AddSingleton(provider => new BusinessCalendar(provider.GetRequiredService<TimeProvider>(), zone));

        services.AddScoped<RegisterVehicle>();
        services.AddScoped<UpdateVehicleDetails>();
        services.AddScoped<ChangeVehicleStatus>();
        services.AddScoped<GetVehicle>();
        services.AddScoped<ListVehicles>();
        services.AddScoped<ImportVehicles>();
        services.AddScoped<VehicleTypeLookup>();
        services.AddScoped<VehicleAlertsLookup>();
        services.AddScoped<VehicleOwnerLookup>();
        services.AddScoped<VehicleCompanyScope>();
        services.AddScoped<ListRentals>();
        services.AddScoped<RentalWriteChecker>();
        services.AddScoped<RentalDtoFactory>();
        services.AddScoped<AddRental>();
        services.AddScoped<UpdateRental>();
        services.AddScoped<EndRental>();
        services.AddScoped<DeleteRental>();

        services.AddScoped<ListVehicleTypes>();
        services.AddScoped<CreateVehicleType>();
        services.AddScoped<RenameVehicleType>();
        services.AddScoped<DeactivateVehicleType>();
        services.AddScoped<ReactivateVehicleType>();

        services.AddScoped<ListGarages>();
        services.AddScoped<CreateGarage>();
        services.AddScoped<RenameGarage>();
        services.AddScoped<DeactivateGarage>();
        services.AddScoped<ReactivateGarage>();
        services.AddScoped<ListExpenseCategories>();
        services.AddScoped<CreateExpenseCategory>();
        services.AddScoped<RenameExpenseCategory>();
        services.AddScoped<DeactivateExpenseCategory>();
        services.AddScoped<ReactivateExpenseCategory>();

        services.AddScoped<ListDocumentCategories>();
        services.AddScoped<CreateDocumentCategory>();
        services.AddScoped<RenameDocumentCategory>();
        services.AddScoped<DeactivateDocumentCategory>();
        services.AddScoped<ReactivateDocumentCategory>();
        services.AddScoped<AddVehicleDocument>();
        services.AddScoped<ListVehicleDocuments>();
        services.AddScoped<InvoiceAttachmentLabeler>();
        services.AddScoped<AddInvoice>();
        services.AddScoped<ListInvoices>();
        services.AddScoped<GetVehicleDocumentContent>();
        services.AddScoped<DeleteVehicleDocument>();
        services.AddScoped<ListCompanies>();
        services.AddScoped<CreateCompany>();
        services.AddScoped<RenameCompany>();
        services.AddScoped<DeactivateCompany>();
        services.AddScoped<ReactivateCompany>();

        services.AddScoped<ExpenseDtoFactory>();
        services.AddScoped<ListExpenses>();
        services.AddScoped<AddExpense>();
        services.AddScoped<UpdateExpense>();
        services.AddScoped<DeleteExpense>();

        services.AddScoped(typeof(ListProblemReferences<>));
        services.AddScoped(typeof(CreateProblemReference<>));
        services.AddScoped(typeof(RenameProblemReference<>));
        services.AddScoped(typeof(DeactivateProblemReference<>));
        services.AddScoped(typeof(ReactivateProblemReference<>));

        services.AddScoped<InterventionDtoFactory>();
        services.AddScoped<ListInterventions>();
        services.AddScoped<AddIntervention>();
        services.AddScoped<DeleteIntervention>();
        services.AddScoped<ChangeInterventionAmount>();

        services.AddScoped<ReportProblem>();
        services.AddScoped<ListVehicleProblems>();
        services.AddScoped<ListFleetProblems>();
        services.AddScoped<GetProblem>();
        services.AddScoped<AnalyzeProblem>();
        services.AddScoped<ProblemActionInterventionCheck>();
        services.AddScoped<AddProblemAction>();
        services.AddScoped<UpdateProblemAction>();
        services.AddScoped<ProblemVehicleStatusSync>();
        services.AddScoped<CloseProblemAction>();

        services.AddScoped<ListDeadlineTypes>();
        services.AddScoped<CreateDeadlineType>();
        services.AddScoped<UpdateDeadlineType>();
        services.AddScoped<DeactivateDeadlineType>();
        services.AddScoped<ReactivateDeadlineType>();
        services.AddScoped<GetDeadlineThresholds>();
        services.AddScoped<UpdateDeadlineThresholds>();
        services.AddScoped<MileageVehicleGuard>();
        services.AddScoped<ListMileageReadings>();
        services.AddScoped<AddMileageReading>();
        services.AddScoped<UpdateMileageReading>();
        services.AddScoped<DeleteMileageReading>();
        services.AddScoped<ListLoans>();
        services.AddScoped<CostLineReader>();
        services.AddScoped<CostCompanyScope>();
        services.AddScoped<GetCostSummary>();
        services.AddScoped<AddLoan>();
        services.AddScoped<UpdateLoan>();
        services.AddScoped<DeleteLoan>();
        services.AddScoped<VehicleDeadlineDtoFactory>();
        services.AddScoped<ListVehicleDeadlines>();
        services.AddScoped<AddVehicleDeadline>();
        services.AddScoped<AssignDeadlineType>();
        services.AddScoped<UpdateVehicleDeadlineInterval>();
        services.AddScoped<CompleteVehicleDeadline>();
        services.AddScoped<ListDashboardDeadlines>();

        services.AddScoped<GetVapidPublicKey>();
        services.AddScoped<UpsertPushSubscription>();
        services.AddScoped<GetDevicePushSubscription>();
        services.AddScoped<ListPushSubscriptions>();
        services.AddScoped<DeletePushSubscription>();
        services.AddScoped<PushDelivery>();
        services.AddScoped<IProblemAlertNotifier, ProblemAlertNotifier>();
        services.AddScoped<SendTestPush>();
        services.AddScoped<DailyAlertCandidates>();
        services.AddScoped<RunDailyAlerts>();

        return services;
    }
}
