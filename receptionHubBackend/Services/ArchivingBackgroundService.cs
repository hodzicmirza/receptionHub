
namespace receptionHubBackend.Services;

public class ArchivingBackgroundService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<ArchivingBackgroundService> _logger;

    public ArchivingBackgroundService(
        IServiceScopeFactory scopeFactory,
        ILogger<ArchivingBackgroundService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("ArchivingBackgroundService started");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                // Run at 3 AM (when the hotel is quietest)
                var now = DateTime.Now;
                var nextRun = DateTime.Today.AddDays(1).AddHours(3); // Tomorrow at 3:00

                var timeUntilRun = nextRun - now;
                if (timeUntilRun < TimeSpan.Zero)
                {
                    timeUntilRun = TimeSpan.FromHours(24); // If 3:00 has passed, wait 24 hours
                }

                _logger.LogInformation($"Next automatic archiving in {timeUntilRun.TotalHours:F1} hours");
                
                await Task.Delay(timeUntilRun, stoppingToken);

                // Run the archiving
                using (var scope = _scopeFactory.CreateScope())
                {
                    var archiveService = scope.ServiceProvider.GetRequiredService<IArchiveService>();
                    var logService = scope.ServiceProvider.GetRequiredService<ILogService>();

                    _logger.LogInformation("Starting automatic archiving of completed reservations...");
                    
                    // Call the archiving method
                    var archived = await archiveService.ArchiveCompletedReservationsAsync();
                    
                    _logger.LogInformation($"Automatic archiving finished. Archived {archived} reservations.");
                    
                    await logService.LogInfoAsync(
                        $"Nightly archiving: archived {archived} reservations",
                        "ArchivingBackgroundService");
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in ArchivingBackgroundService");
            }
        }
    }
}