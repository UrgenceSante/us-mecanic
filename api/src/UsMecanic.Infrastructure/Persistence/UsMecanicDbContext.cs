using Microsoft.EntityFrameworkCore;
using UsMecanic.Domain.Companies;
using UsMecanic.Domain.Costs;
using UsMecanic.Domain.Deadlines;
using UsMecanic.Domain.Documents;
using UsMecanic.Domain.Maintenance;
using UsMecanic.Domain.Mileage;
using UsMecanic.Domain.Notifications;
using UsMecanic.Domain.Problems;
using UsMecanic.Domain.Rentals;
using UsMecanic.Domain.Vehicles;
using UsMecanic.Infrastructure.Documents;

namespace UsMecanic.Infrastructure.Persistence;

public sealed class UsMecanicDbContext(DbContextOptions<UsMecanicDbContext> options) : DbContext(options)
{
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();

    public DbSet<VehicleType> VehicleTypes => Set<VehicleType>();

    public DbSet<Garage> Garages => Set<Garage>();

    public DbSet<ExpenseCategory> ExpenseCategories => Set<ExpenseCategory>();

    public DbSet<Expense> Expenses => Set<Expense>();

    public DbSet<DocumentCategory> DocumentCategories => Set<DocumentCategory>();

    public DbSet<Document> Documents => Set<Document>();

    internal DbSet<DocumentContentRecord> DocumentContents => Set<DocumentContentRecord>();

    public DbSet<Company> Companies => Set<Company>();

    public DbSet<Rental> Rentals => Set<Rental>();

    public DbSet<Intervention> Interventions => Set<Intervention>();

    public DbSet<Problem> Problems => Set<Problem>();

    public DbSet<DeadlineType> DeadlineTypes => Set<DeadlineType>();

    public DbSet<DeadlineThresholds> GlobalDeadlineThresholds => Set<DeadlineThresholds>();

    public DbSet<VehicleDeadline> VehicleDeadlines => Set<VehicleDeadline>();

    public DbSet<MileageReading> MileageReadings => Set<MileageReading>();

    public DbSet<Loan> Loans => Set<Loan>();

    public DbSet<EmittedAlert> EmittedAlerts => Set<EmittedAlert>();

    public DbSet<DailyAlertRun> DailyAlertRuns => Set<DailyAlertRun>();

    public DbSet<PushSubscription> PushSubscriptions => Set<PushSubscription>();

    public DbSet<ProblemNature> ProblemNatures => Set<ProblemNature>();

    public DbSet<ProblemElement> ProblemElements => Set<ProblemElement>();

    public DbSet<ProblemActor> ProblemActors => Set<ProblemActor>();

    public DbSet<ProblemActionType> ProblemActionTypes => Set<ProblemActionType>();

    public DbSet<ProblemConstraint> ProblemConstraints => Set<ProblemConstraint>();

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(UsMecanicDbContext).Assembly);
}
