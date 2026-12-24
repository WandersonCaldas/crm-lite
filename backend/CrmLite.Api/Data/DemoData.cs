using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Domain;

namespace CrmLite.Api.Data;

/// <summary>
/// Monta uma operação fictícia em torno da data atual. A semente é fixa: o mesmo dia gera sempre os
/// mesmos negócios. Metade dos registros fica com o administrador, para que o painel dele tenha conteúdo.
/// </summary>
internal class DemoData(AppClock clock, PasswordService passwords, User admin, List<Stage> stages)
{
    private static readonly int[] OpenPerStage = [7, 6, 6, 5];

    // Meses atrás em que cada negócio fechou; o mês atual e os recentes concentram mais vendas.
    private static readonly int[] WonMonthsAgo =
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 6, 7, 7, 8, 8, 9, 9, 10, 11, 11];
    private static readonly int[] LostMonthsAgo = [0, 0, 1, 1, 2, 3, 4, 5, 6, 7, 8, 10];

    private static readonly TimeOnly[] AppointmentSlots = [new(9, 0), new(11, 0), new(14, 0), new(16, 0)];

    private readonly Random random = new(2026);
    private readonly DateTimeOffset now = clock.Now;
    private readonly DateOnly today = clock.Today;

    private readonly List<User> sellers = [];
    private readonly List<Customer> customers = [];
    private readonly List<Opportunity> opportunities = [];
    private readonly List<Lead> leads = [];
    private readonly List<Interaction> interactions = [];
    private readonly List<TaskItem> tasks = [];
    private readonly List<Appointment> appointments = [];
    private int phoneCounter;

    public void AddTo(CrmDbContext db)
    {
        CreateSellers();
        CreateCustomers();
        CreateOpportunities();
        CreateLeads();
        CreateTasks();
        CreateAppointments();

        db.AddRange(sellers);
        db.AddRange(customers);
        db.AddRange(opportunities);
        db.AddRange(leads);
        db.AddRange(interactions);
        db.AddRange(tasks);
        db.AddRange(appointments);
    }

    private void CreateSellers()
    {
        foreach (var name in DemoCatalog.Sellers)
        {
            sellers.Add(new User
            {
                Name = name,
                Email = EmailFor(name),
                Phone = NextPhone("11"),
                Role = UserRole.Seller,
                // Senha descartada: para usar a conta, o administrador precisa redefini-la.
                PasswordHash = passwords.Hash(Convert.ToHexString(RandomNumberGenerator.GetBytes(32))),
                CreatedAt = PastMoment(380),
            });
        }
    }

    private void CreateCustomers()
    {
        foreach (var entry in DemoCatalog.Companies)
        {
            var index = customers.Count;
            var customer = new Customer
            {
                Type = CustomerType.Company,
                Name = entry.Name,
                TradeName = entry.TradeName,
                Document = NextCnpj(isAlphanumeric: index % 9 == 8),
                Email = $"contato.{Slug(entry.TradeName)}@exemplo.com.br",
                Phone = NextPhone(entry.Ddd),
                Address = entry.Address,
                City = entry.City,
                State = entry.State,
                Segment = entry.Segment,
                Owner = OwnerFor(index),
                CreatedAt = PastMoment(400 - index * 11),
            };

            customer.Contacts.Add(CreateContact(entry.Contact, entry.Position, entry.Ddd, isPrimary: true));
            if (entry.SecondContact is not null)
            {
                customer.Contacts.Add(CreateContact(entry.SecondContact, entry.SecondPosition, entry.Ddd, isPrimary: false));
            }

            customers.Add(customer);
        }

        foreach (var entry in DemoCatalog.People)
        {
            customers.Add(new Customer
            {
                Type = CustomerType.Person,
                Name = entry.Name,
                Document = NextCpf(),
                Email = EmailFor(entry.Name),
                Phone = NextPhone(entry.Ddd),
                Address = entry.Address,
                City = entry.City,
                State = entry.State,
                Segment = entry.Segment,
                Owner = OwnerFor(customers.Count),
                CreatedAt = PastMoment(400 - customers.Count * 11),
            });
        }

        customers[1].Notes = "Prefere contato por WhatsApp, no fim da tarde.";
        customers[4].Notes = "Pagamentos sempre no dia 10. Exige pedido de compra para faturar.";
        customers[11].Notes = "Cliente desde a primeira unidade; planeja abrir a segunda no ano que vem.";
        customers[17].IsActive = false;
        customers[17].Notes = "Encerrou as atividades nesta cidade.";
    }

    private void CreateOpportunities()
    {
        var active = customers.Where(c => c.IsActive).ToList();
        var openStages = stages.Where(s => s.Kind == StageKind.Open).ToList();

        for (var i = 0; i < openStages.Count; i++)
        {
            for (var position = 0; position < OpenPerStage[i]; position++)
            {
                AddOpen(active[opportunities.Count % active.Count], openStages[i], position);
            }
        }

        var won = stages.Single(s => s.Kind == StageKind.Won);
        for (var position = 0; position < WonMonthsAgo.Length; position++)
        {
            AddClosed(active[opportunities.Count % active.Count], won, position, WonMonthsAgo[position]);
        }

        var lost = stages.Single(s => s.Kind == StageKind.Lost);
        for (var position = 0; position < LostMonthsAgo.Length; position++)
        {
            AddClosed(active[opportunities.Count % active.Count], lost, position, LostMonthsAgo[position]);
        }
    }

    private void AddOpen(Customer customer, Stage stage, int position)
    {
        // Uma em cada cinco fica parada há semanas, para alimentar o alerta de negócios esquecidos.
        var isStale = opportunities.Count % 5 == 2;
        var lastActivity = PastMoment(isStale ? random.Next(18, 45) : random.Next(0, 10));
        var createdAt = MomentBefore(lastActivity, random.Next(8, 60));

        var opportunity = CreateOpportunity(customer, stage, position, createdAt);
        opportunity.StageChangedAt = stage.Position == 0 ? createdAt : MomentBefore(lastActivity, 3);
        opportunity.UpdatedAt = opportunity.StageChangedAt;
        opportunity.ExpectedCloseDate = Weekday(today.AddDays(random.Next(isStale ? -6 : 2, 50)));

        AddConversations(opportunity, count: random.Next(1, 4), createdAt, lastActivity);
    }

    private void AddClosed(Customer customer, Stage stage, int position, int monthsAgo)
    {
        var closedAt = MomentInMonth(monthsAgo);
        var createdAt = MomentBefore(closedAt, random.Next(12, 75));

        var opportunity = CreateOpportunity(customer, stage, position, createdAt);
        opportunity.ClosedAt = closedAt;
        opportunity.StageChangedAt = closedAt;
        opportunity.UpdatedAt = closedAt;
        opportunity.ExpectedCloseDate = clock.ToLocalDate(closedAt).AddDays(random.Next(-8, 9));

        var content = $"Etapa alterada de “Negociação” para “{stage.Name}”.";
        if (stage.Kind == StageKind.Lost)
        {
            opportunity.LostReason = DemoCatalog.LostReasons[position % DemoCatalog.LostReasons.Length];
            content += $" Motivo da perda: {opportunity.LostReason}";
        }

        AddConversations(opportunity, count: random.Next(1, 4), createdAt, closedAt);
        AddInteraction(InteractionType.System, content, closedAt, opportunity.Owner, opportunity.Customer, opportunity: opportunity);
    }

    private Opportunity CreateOpportunity(Customer customer, Stage stage, int position, DateTimeOffset createdAt)
    {
        var offer = DemoCatalog.Offers[opportunities.Count * 5 % DemoCatalog.Offers.Length];
        var opportunity = new Opportunity
        {
            Title = offer.Title,
            Notes = offer.Notes,
            Customer = customer,
            Contact = customer.Contacts.FirstOrDefault(),
            Stage = stage,
            Position = position,
            Value = random.Next(offer.MinValue / 50, offer.MaxValue / 50 + 1) * 50,
            Source = Pick(Enum.GetValues<LeadSource>()),
            Owner = OwnerFor(opportunities.Count),
            CreatedAt = createdAt,
        };

        // Ninguém negocia antes de existir como cliente.
        if (customer.CreatedAt > createdAt)
        {
            customer.CreatedAt = createdAt;
        }

        opportunities.Add(opportunity);
        return opportunity;
    }

    private void AddConversations(Opportunity opportunity, int count, DateTimeOffset from, DateTimeOffset until)
    {
        var contact = opportunity.Contact?.Name ?? opportunity.Customer.Name;
        var first = random.Next(DemoCatalog.Conversations.Length);

        for (var i = 1; i <= count; i++)
        {
            var (type, template) = DemoCatalog.Conversations[(first + i * 5) % DemoCatalog.Conversations.Length];
            var content = string.Format(CultureInfo.InvariantCulture, template, contact, LowerFirst(opportunity.Title));
            var day = Weekday(clock.ToLocalDate(from + (until - from) * i / count));
            var moment = Earliest(clock.At(day, BusinessTime()), until.AddMinutes(-20 * (count - i + 1)));
            AddInteraction(type, content, moment < from ? from : moment, opportunity.Owner, opportunity.Customer, opportunity: opportunity);
        }
    }

    private void CreateLeads()
    {
        LeadStatus[] cycle =
            [LeadStatus.New, LeadStatus.Contacted, LeadStatus.New, LeadStatus.Qualified, LeadStatus.Contacted, LeadStatus.Discarded];

        foreach (var entry in DemoCatalog.Leads)
        {
            var index = leads.Count;
            var status = cycle[index % cycle.Length];
            var createdAt = status == LeadStatus.New ? PastMoment(random.Next(0, 9)) : PastMoment(random.Next(5, 75));
            var lead = CreateLead(entry.Name, entry.Company, NextPhone(entry.Ddd), entry.Source, status, createdAt);
            lead.Notes = entry.Notes;

            if (status != LeadStatus.New)
            {
                AddLeadConversation(lead, Earliest(createdAt.AddDays(random.Next(1, 4)), now));
            }
        }

        // Alguns clientes nasceram de leads convertidos.
        foreach (var customer in customers.Where(c => c.Contacts.Count > 0 && c.IsActive).TakeLast(5))
        {
            var contact = customer.Contacts[0];
            var lead = CreateLead(
                contact.Name, customer.Name, contact.Phone, Pick(Enum.GetValues<LeadSource>()), LeadStatus.Converted,
                MomentBefore(customer.CreatedAt, random.Next(4, 20)));
            lead.Customer = customer;
            lead.Owner = customer.Owner;
            AddLeadConversation(lead, customer.CreatedAt.AddHours(-2));
        }
    }

    private Lead CreateLead(
        string name, string? company, string? phone, LeadSource source, LeadStatus status, DateTimeOffset createdAt)
    {
        var lead = new Lead
        {
            Name = name,
            Company = company,
            Email = EmailFor(name),
            Phone = phone,
            Source = source,
            Status = status,
            EstimatedValue = status == LeadStatus.New && leads.Count % 4 == 0 ? null : random.Next(6, 60) * 500,
            Owner = OwnerFor(leads.Count),
            CreatedAt = createdAt,
        };
        leads.Add(lead);
        return lead;
    }

    private void AddLeadConversation(Lead lead, DateTimeOffset moment)
    {
        var (type, template) = DemoCatalog.LeadConversations[leads.Count % DemoCatalog.LeadConversations.Length];
        lead.UpdatedAt = moment;
        AddInteraction(
            type, string.Format(CultureInfo.InvariantCulture, template, lead.Name), moment, lead.Owner, lead.Customer, lead);
    }

    private void CreateTasks()
    {
        int[] openDueInDays = [-6, -4, -3, -2, -1, 0, 0, 0, 0, 0, 1, 1, 2, 3, 4, 5, 7, 9, 12, 16];
        const int doneCount = 14;

        var open = opportunities.Where(o => o.ClosedAt is null).ToList();
        for (var i = 0; i < openDueInDays.Length; i++)
        {
            var opportunity = open[i * 7 % open.Count];
            var task = CreateTask(i, today.AddDays(openDueInDays[i]), PastMoment(random.Next(7, 14)));
            Link(task, opportunity);

            if (openDueInDays[i] >= 0 && i % 3 == 0)
            {
                task.RemindAt = clock.At(task.DueDate!.Value, new TimeOnly(8, 30));
            }
        }

        // Uma ideia sem prazo e um retorno de lead.
        CreateTask(5, dueDate: null, PastMoment(6)).Title = "Montar lista de clientes para a campanha de relacionamento";
        var leadTask = CreateTask(6, today.AddDays(2), PastMoment(1));
        leadTask.Title = "Retornar contato do lead";
        leadTask.Lead = leads.First(l => l.Status == LeadStatus.Qualified);

        for (var i = 0; i < doneCount; i++)
        {
            var completedAt = PastMoment(1 + i * 3);
            var task = CreateTask(i, clock.ToLocalDate(completedAt).AddDays(random.Next(0, 3)), MomentBefore(completedAt, 5));
            Link(task, opportunities[i * 3 % opportunities.Count]);
            task.IsDone = true;
            task.CompletedAt = completedAt;
            task.UpdatedAt = completedAt;
        }
    }

    private TaskItem CreateTask(int index, DateOnly? dueDate, DateTimeOffset createdAt)
    {
        var (title, priority) = DemoCatalog.Tasks[index % DemoCatalog.Tasks.Length];
        var task = new TaskItem
        {
            Title = title,
            Priority = priority,
            DueDate = dueDate,
            Owner = OwnerFor(index),
            CreatedAt = createdAt,
        };
        tasks.Add(task);
        return task;
    }

    private static void Link(TaskItem task, Opportunity opportunity)
    {
        task.Opportunity = opportunity;
        task.Customer = opportunity.Customer;
    }

    private void CreateAppointments()
    {
        const int total = 22;
        var monday = today.AddDays(-(((int)today.DayOfWeek + 6) % 7));
        var workdays = Enumerable.Range(0, 26).Select(monday.AddDays).Where(d => !IsWeekend(d)).ToList();
        var open = opportunities.Where(o => o.ClosedAt is null).ToList();

        // Dois compromissos hoje para o administrador, se for dia útil; os demais se espalham pelas semanas.
        if (!IsWeekend(today))
        {
            AddAppointment(today, AppointmentSlots[1], admin, open[0]);
            AddAppointment(today, AppointmentSlots[3], admin, open[2]);
        }

        for (var i = 0; appointments.Count < total; i++)
        {
            var day = workdays[i * 3 % workdays.Count];
            var slot = AppointmentSlots[i % AppointmentSlots.Length];
            var owner = OwnerFor(i);
            var startsAt = clock.At(day, slot);

            if (!appointments.Any(a => a.Owner == owner && a.StartsAt == startsAt))
            {
                AddAppointment(day, slot, owner, open[i * 5 % open.Count]);
            }
        }
    }

    private void AddAppointment(DateOnly day, TimeOnly time, User owner, Opportunity opportunity)
    {
        var entry = DemoCatalog.Appointments[appointments.Count % DemoCatalog.Appointments.Length];
        var startsAt = clock.At(day, time);
        appointments.Add(new Appointment
        {
            Type = entry.Type,
            Title = $"{entry.Title} – {opportunity.Customer.TradeName ?? opportunity.Customer.Name}",
            Description = $"Assunto: {LowerFirst(opportunity.Title)}.",
            Location = entry.Type == AppointmentType.Visit
                ? $"{opportunity.Customer.Address}, {opportunity.Customer.City}/{opportunity.Customer.State}"
                : entry.Location,
            StartsAt = startsAt,
            EndsAt = startsAt.AddMinutes(entry.Minutes),
            Customer = opportunity.Customer,
            Opportunity = opportunity,
            Owner = owner,
            CreatedAt = PastMoment(8),
        });
    }

    private void AddInteraction(
        InteractionType type, string content, DateTimeOffset occurredAt, User user, Customer? customer,
        Lead? lead = null, Opportunity? opportunity = null) =>
        interactions.Add(new Interaction
        {
            Type = type,
            Content = content,
            OccurredAt = occurredAt,
            CreatedAt = occurredAt,
            User = user,
            Customer = customer,
            Lead = lead,
            Opportunity = opportunity,
        });

    private Contact CreateContact(string name, string? position, string ddd, bool isPrimary) => new()
    {
        Name = name,
        Position = position,
        Email = EmailFor(name),
        Phone = NextPhone(ddd),
        IsPrimary = isPrimary,
    };

    private User OwnerFor(int index) => index % 2 == 0 ? admin : sellers[index / 2 % sellers.Count];

    private T Pick<T>(T[] options) => options[random.Next(options.Length)];

    // ---- Datas ----

    private TimeOnly BusinessTime() => new(random.Next(9, 18), random.Next(0, 4) * 15);

    /// <summary>Momento em horário comercial de um dia útil passado, nunca no futuro.</summary>
    private DateTimeOffset PastMoment(int daysAgo) => MomentBefore(now, daysAgo);

    private DateTimeOffset MomentBefore(DateTimeOffset reference, int daysAgo)
    {
        var day = Weekday(clock.ToLocalDate(reference).AddDays(-daysAgo));
        var moment = clock.At(day, BusinessTime());
        while (moment >= reference)
        {
            day = Weekday(day.AddDays(-1));
            moment = clock.At(day, BusinessTime());
        }

        return moment;
    }

    /// <summary>Momento dentro do mês indicado; no mês atual, entre o primeiro dia e agora.</summary>
    private DateTimeOffset MomentInMonth(int monthsAgo)
    {
        var month = clock.CurrentMonth.AddMonths(-monthsAgo);
        var lastDay = monthsAgo == 0 ? today.Day : DateTime.DaysInMonth(month.Year, month.Month);
        var moment = clock.At(month.AddDays(random.Next(0, lastDay)), BusinessTime());

        // Nas primeiras horas do mês ainda não houve expediente.
        return moment < now ? moment : clock.StartOf(clock.CurrentMonth) + (now - clock.StartOf(clock.CurrentMonth)) / 2;
    }

    private static DateTimeOffset Earliest(DateTimeOffset first, DateTimeOffset second) => first < second ? first : second;

    private static bool IsWeekend(DateOnly date) => date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday;

    /// <summary>A própria data ou, no fim de semana, a sexta-feira anterior.</summary>
    private static DateOnly Weekday(DateOnly date) => date.DayOfWeek switch
    {
        DayOfWeek.Saturday => date.AddDays(-1),
        DayOfWeek.Sunday => date.AddDays(-2),
        _ => date,
    };

    // ---- Dados cadastrais ----

    /// <summary>Celulares no formato 90000-00NN, faixa sem uso real.</summary>
    private string NextPhone(string ddd) => $"{ddd}90000{++phoneCounter:0000}";

    private string NextCpf()
    {
        var digits = NextCharacters("0123456789", 9);
        return digits + BrazilianDocument.CpfCheckDigits(digits);
    }

    private string NextCnpj(bool isAlphanumeric)
    {
        var root = NextCharacters(isAlphanumeric ? "0123456789ABCDEFGHJKLMNPRSTVWXYZ" : "0123456789", 8) + "0001";
        return root + BrazilianDocument.CnpjCheckDigits(root);
    }

    private string NextCharacters(string alphabet, int length) =>
        string.Concat(Enumerable.Range(0, length).Select(_ => alphabet[random.Next(alphabet.Length)]));

    private static string EmailFor(string name) => $"{Slug(name)}@exemplo.com.br";

    private static string Slug(string text)
    {
        var plain = text.Normalize(NormalizationForm.FormD)
            .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark && c != '.');
        return string.Join('.', string.Concat(plain).ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries));
    }

    private static string LowerFirst(string text) => char.ToLowerInvariant(text[0]) + text[1..];
}
