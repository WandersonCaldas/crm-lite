using CrmLite.Api.Features.Appointments;
using CrmLite.Api.Features.Auth;
using CrmLite.Api.Features.Company;
using CrmLite.Api.Features.Customers;
using CrmLite.Api.Features.Dashboard;
using CrmLite.Api.Features.Health;
using CrmLite.Api.Features.Interactions;
using CrmLite.Api.Features.Leads;
using CrmLite.Api.Features.Notifications;
using CrmLite.Api.Features.Opportunities;
using CrmLite.Api.Features.Reports;
using CrmLite.Api.Features.Search;
using CrmLite.Api.Features.Setup;
using CrmLite.Api.Features.Stages;
using CrmLite.Api.Features.Tasks;
using CrmLite.Api.Features.Users;

namespace CrmLite.Api.Features;

public static class FeatureRoutes
{
    public static void MapFeatures(this WebApplication app)
    {
        app.MapHealth();

        var api = app.MapGroup("/api");
        api.MapSetup();
        api.MapAuth();
        api.MapUsers();
        api.MapCompany();
        api.MapStages();
        api.MapCustomers();
        api.MapContacts();
        api.MapLeads();
        api.MapOpportunities();
        api.MapAppointments();
        api.MapTasks();
        api.MapInteractions();
        api.MapNotifications();
        api.MapSearch();
        api.MapDashboard();
        api.MapReports();
    }
}
