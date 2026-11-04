using AltuVera.HRIS.Domain.Entities.Attendance;
using AltuVera.HRIS.Domain.Entities.Employees;
using AltuVera.HRIS.Domain.Entities.Organization;
using AltuVera.HRIS.Domain.Entities.Payroll;
using AltuVera.HRIS.Domain.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace AltuVera.HRIS.Infrastructure.Data;

public static class AppDbContextSeed
{
    private const string AdminRole    = "Admin";
    private const string HRRole       = "HR";
    private const string ManagerRole  = "Manager";
    private const string EmployeeRole = "Employee";

    public static async Task SeedAsync(IServiceProvider services)
    {
        var db          = services.GetRequiredService<AppDbContext>();
        var roleManager = services.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = services.GetRequiredService<UserManager<IdentityUser>>();
        var logger      = services.GetRequiredService<ILogger<AppDbContext>>();

        await SeedRolesAsync(roleManager, logger);
        await SeedAdminAsync(userManager, logger);
        await SeedReferenceDataAsync(db, logger);
        await SeedEmployeesAsync(db, logger);
        await SeedAttendanceAsync(db, logger);
        await SeedPayrollAsync(db, logger);
    }

    // ── Roles & Auth ──────────────────────────────────────────────────────────

    private static async Task SeedRolesAsync(RoleManager<IdentityRole> roleManager, ILogger logger)
    {
        foreach (var role in new[] { AdminRole, HRRole, ManagerRole, EmployeeRole })
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new IdentityRole(role));
                logger.LogInformation("Created role: {Role}", role);
            }
        }
    }

    private static async Task SeedAdminAsync(UserManager<IdentityUser> userManager, ILogger logger)
    {
        const string adminUsername = "admin";
        const string adminEmail    = "admin@altusvera.com";
        const string adminPassword = "Admin@2026!";

        if (await userManager.FindByNameAsync(adminUsername) is null)
        {
            var admin = new IdentityUser { UserName = adminUsername, Email = adminEmail, EmailConfirmed = true };
            var result = await userManager.CreateAsync(admin, adminPassword);
            if (result.Succeeded)
                await userManager.AddToRoleAsync(admin, AdminRole);
        }
    }

    // ── Reference / Lookup Data ───────────────────────────────────────────────

    private static async Task SeedReferenceDataAsync(AppDbContext db, ILogger logger)
    {
        logger.LogInformation("Seeding reference data...");

        // ── Org Units ────────────────────────────────────────────────────────
        OrgUnit headOffice, itDiv, hrDiv, finDiv, salesDiv, opsDiv;
        if (!await db.OrgUnits.AnyAsync(x => x.Abbreviation == "HO"))
        {
            headOffice = OrgUnit.Create("Head Office",         "HO",  null, null, null, "No. 10, Galle Road, Colombo 03", "+94112345678", null, "info@altusvera.lk",        true, true);
            itDiv      = OrgUnit.Create("IT Division",         "IT",  null, null, null, "Head Office",                    null,            null, "it@altusvera.lk",         true, false);
            hrDiv      = OrgUnit.Create("HR Division",         "HR",  null, null, null, "Head Office",                    null,            null, "hr@altusvera.lk",         true, false);
            finDiv     = OrgUnit.Create("Finance Division",    "FIN", null, null, null, "Head Office",                    null,            null, "finance@altusvera.lk",    true, false);
            salesDiv   = OrgUnit.Create("Sales Division",      "SLS", null, null, null, "Head Office",                    null,            null, "sales@altusvera.lk",      true, false);
            opsDiv     = OrgUnit.Create("Operations Division", "OPS", null, null, null, "Head Office",                    null,            null, "operations@altusvera.lk", true, false);
            db.OrgUnits.AddRange(headOffice, itDiv, hrDiv, finDiv, salesDiv, opsDiv);
            await db.SaveChangesAsync();
        }
        else
        {
            headOffice = await db.OrgUnits.FirstAsync(x => x.Abbreviation == "HO");
            itDiv      = await db.OrgUnits.FirstAsync(x => x.Abbreviation == "IT");
            hrDiv      = await db.OrgUnits.FirstAsync(x => x.Abbreviation == "HR");
            finDiv     = await db.OrgUnits.FirstAsync(x => x.Abbreviation == "FIN");
            salesDiv   = await db.OrgUnits.FirstAsync(x => x.Abbreviation == "SLS");
            opsDiv     = await db.OrgUnits.FirstAsync(x => x.Abbreviation == "OPS");
        }

        // ── Departments ──────────────────────────────────────────────────────
        if (!await db.Departments.AnyAsync(x => x.Name == "Software Development"))
        {
            db.Departments.AddRange(
                Department.Create("Software Development", itDiv.Id),
                Department.Create("Infrastructure",       itDiv.Id),
                Department.Create("Human Resources",      hrDiv.Id),
                Department.Create("Payroll",              hrDiv.Id),
                Department.Create("Accounts",             finDiv.Id),
                Department.Create("Internal Audit",       finDiv.Id),
                Department.Create("Sales",                salesDiv.Id),
                Department.Create("Marketing",            salesDiv.Id),
                Department.Create("Procurement",          opsDiv.Id),
                Department.Create("Administration",       opsDiv.Id));
            await db.SaveChangesAsync();
        }

        // ── Designations ─────────────────────────────────────────────────────
        if (!await db.Designations.AnyAsync(x => x.Code == "CEO"))
        {
            db.Designations.AddRange(
                Designation.Create("Chief Executive Officer",  "CEO",  headOffice.Id),
                Designation.Create("Chief Technology Officer", "CTO",  itDiv.Id),
                Designation.Create("Chief Financial Officer",  "CFO",  finDiv.Id),
                Designation.Create("HR Manager",               "HRM",  hrDiv.Id),
                Designation.Create("Senior Software Engineer", "SSE",  itDiv.Id),
                Designation.Create("Junior Software Engineer", "JSE",  itDiv.Id),
                Designation.Create("DevOps Engineer",          "DOE",  itDiv.Id),
                Designation.Create("Accounts Executive",       "ACEX", finDiv.Id),
                Designation.Create("Accounts Officer",         "ACO",  finDiv.Id),
                Designation.Create("Sales Executive",          "SEX",  salesDiv.Id),
                Designation.Create("Sales Officer",            "SOF",  salesDiv.Id),
                Designation.Create("System Administrator",     "SYS",  itDiv.Id),
                Designation.Create("HR Officer",               "HRO",  hrDiv.Id),
                Designation.Create("Administrative Officer",   "ADM",  opsDiv.Id),
                Designation.Create("Procurement Officer",      "PRO",  opsDiv.Id));
            await db.SaveChangesAsync();
        }

        // ── Grades ───────────────────────────────────────────────────────────
        if (!await db.Grades.AnyAsync(x => x.Name.StartsWith("Grade A")))
        {
            db.Grades.AddRange(
                Grade.Create("Grade A – Executive", 1),
                Grade.Create("Grade B – Senior",    2),
                Grade.Create("Grade C – Mid",       3),
                Grade.Create("Grade D – Junior",    4),
                Grade.Create("Grade E – Trainee",   5));
            await db.SaveChangesAsync();
        }

        // ── Cost Centers ─────────────────────────────────────────────────────
        if (!await db.CostCenters.AnyAsync(x => x.Code == "CC-IT"))
        {
            db.CostCenters.AddRange(
                CostCenter.Create("CC-IT",  "IT Cost Center",         itDiv.Id),
                CostCenter.Create("CC-HR",  "HR Cost Center",         hrDiv.Id),
                CostCenter.Create("CC-FIN", "Finance Cost Center",    finDiv.Id),
                CostCenter.Create("CC-SLS", "Sales Cost Center",      salesDiv.Id),
                CostCenter.Create("CC-OPS", "Operations Cost Center", opsDiv.Id));
            await db.SaveChangesAsync();
        }

        // ── Leave Types ──────────────────────────────────────────────────────
        if (!await db.LeaveTypes.AnyAsync(x => x.Code == "AL"))
        {
            db.LeaveTypes.AddRange(
                LeaveTypeMaster.Create("Annual Leave",    "AL",  false, null),
                LeaveTypeMaster.Create("Sick Leave",      "SL",  false, null),
                LeaveTypeMaster.Create("Casual Leave",    "CL",  false, null),
                LeaveTypeMaster.Create("Maternity Leave", "ML",  false, null),
                LeaveTypeMaster.Create("Duty Leave",      "DL",  false, null),
                LeaveTypeMaster.Create("Short Leave",     "STL", true,  120));
            await db.SaveChangesAsync();
        }
    }

    // ── Employees ─────────────────────────────────────────────────────────────

    private static async Task SeedEmployeesAsync(AppDbContext db, ILogger logger)
    {
        if (await db.Employees.AnyAsync()) return;

        logger.LogInformation("Seeding employees...");

        var orgUnits     = await db.OrgUnits.ToListAsync();
        var departments  = await db.Departments.ToListAsync();
        var designations = await db.Designations.ToListAsync();
        var grades       = await db.Grades.ToListAsync();
        var leaveTypes   = await db.LeaveTypes.ToListAsync();

        // If the expected seed reference data wasn't seeded (e.g. different data existed),
        // we cannot map employees correctly so skip gracefully.
        if (!orgUnits.Any(x => x.Abbreviation == "HO") ||
            !departments.Any(x => x.Name == "Administration") ||
            !designations.Any(x => x.Code == "CEO") ||
            !grades.Any(x => x.Name.StartsWith("Grade A")))
        {
            logger.LogWarning("Reference data not in expected shape — skipping employee seed.");
            return;
        }

        OrgUnit     O(string abbr) => orgUnits.First(x => x.Abbreviation == abbr);
        Department  D(string name) => departments.First(x => x.Name == name);
        Designation G(string code) => designations.First(x => x.Code == code);
        Grade       R(string name) => grades.First(x => x.Name.StartsWith(name));

        var employees = new List<(Employee emp, int deptId, int desigId, int gradeId)>();

        void Add(Employee e, string dept, string desig, string grade)
            => employees.Add((e, D(dept).Id, G(desig).Id, R(grade).Id));

        // 001 – CEO
        var e001 = Employee.Create(1, "Saman Perera", "S. Perera", CallingTitle.Mr, "Saman",
            new DateOnly(1975, 3, 15), Gender.Male, "saman.perera@altusvera.lk",
            new DateOnly(2015, 1, 5), O("HO").Id, EmploymentBasis.Permanent);
        Add(e001, "Administration", "CEO", "Grade A");

        // 002 – CTO
        var e002 = Employee.Create(2, "Nimal Silva", "N. Silva", CallingTitle.Mr, "Nimal",
            new DateOnly(1978, 7, 22), Gender.Male, "nimal.silva@altusvera.lk",
            new DateOnly(2015, 2, 1), O("IT").Id, EmploymentBasis.Permanent);
        Add(e002, "Software Development", "CTO", "Grade A");

        // 003 – CFO
        var e003 = Employee.Create(3, "Kamani Fernando", "K. Fernando", CallingTitle.Mrs, "Kamani",
            new DateOnly(1980, 11, 8), Gender.Female, "kamani.fernando@altusvera.lk",
            new DateOnly(2015, 3, 1), O("FIN").Id, EmploymentBasis.Permanent);
        Add(e003, "Accounts", "CFO", "Grade A");

        // 004 – HR Manager
        var e004 = Employee.Create(4, "Dilani Jayasinghe", "D. Jayasinghe", CallingTitle.Miss, "Dilani",
            new DateOnly(1983, 5, 19), Gender.Female, "dilani.j@altusvera.lk",
            new DateOnly(2016, 4, 1), O("HR").Id, EmploymentBasis.Permanent);
        Add(e004, "Human Resources", "HRM", "Grade B");

        // 005 – Senior Software Engineer
        var e005 = Employee.Create(5, "Ruwan Bandara", "R. Bandara", CallingTitle.Mr, "Ruwan",
            new DateOnly(1988, 2, 14), Gender.Male, "ruwan.bandara@altusvera.lk",
            new DateOnly(2017, 6, 1), O("IT").Id, EmploymentBasis.Permanent);
        Add(e005, "Software Development", "SSE", "Grade B");

        // 006 – Senior Software Engineer
        var e006 = Employee.Create(6, "Priya Wickramasinghe", "P. Wickramasinghe", CallingTitle.Miss, "Priya",
            new DateOnly(1990, 9, 3), Gender.Female, "priya.w@altusvera.lk",
            new DateOnly(2018, 1, 15), O("IT").Id, EmploymentBasis.Permanent);
        Add(e006, "Software Development", "SSE", "Grade B");

        // 007 – DevOps Engineer
        var e007 = Employee.Create(7, "Kasun Rathnayake", "K. Rathnayake", CallingTitle.Mr, "Kasun",
            new DateOnly(1991, 4, 27), Gender.Male, "kasun.r@altusvera.lk",
            new DateOnly(2019, 3, 1), O("IT").Id, EmploymentBasis.Permanent);
        Add(e007, "Infrastructure", "DOE", "Grade C");

        // 008 – Junior Software Engineer
        var e008 = Employee.Create(8, "Hasini Perera", "H. Perera", CallingTitle.Miss, "Hasini",
            new DateOnly(1996, 8, 12), Gender.Female, "hasini.p@altusvera.lk",
            new DateOnly(2022, 7, 4), O("IT").Id, EmploymentBasis.Permanent);
        Add(e008, "Software Development", "JSE", "Grade D");

        // 009 – Junior Software Engineer
        var e009 = Employee.Create(9, "Dinesh Madusanka", "D. Madusanka", CallingTitle.Mr, "Dinesh",
            new DateOnly(1997, 1, 30), Gender.Male, "dinesh.m@altusvera.lk",
            new DateOnly(2022, 9, 1), O("IT").Id, EmploymentBasis.Contract);
        Add(e009, "Software Development", "JSE", "Grade D");

        // 010 – System Administrator
        var e010 = Employee.Create(10, "Lasith Gunawardena", "L. Gunawardena", CallingTitle.Mr, "Lasith",
            new DateOnly(1989, 6, 18), Gender.Male, "lasith.g@altusvera.lk",
            new DateOnly(2018, 8, 1), O("IT").Id, EmploymentBasis.Permanent);
        Add(e010, "Infrastructure", "SYS", "Grade C");

        // 011 – Accounts Executive
        var e011 = Employee.Create(11, "Nadeeka Kumari", "N. Kumari", CallingTitle.Mrs, "Nadeeka",
            new DateOnly(1985, 12, 5), Gender.Female, "nadeeka.k@altusvera.lk",
            new DateOnly(2016, 9, 1), O("FIN").Id, EmploymentBasis.Permanent);
        Add(e011, "Accounts", "ACEX", "Grade B");

        // 012 – Accounts Officer
        var e012 = Employee.Create(12, "Chanaka Dissanayake", "C. Dissanayake", CallingTitle.Mr, "Chanaka",
            new DateOnly(1992, 3, 22), Gender.Male, "chanaka.d@altusvera.lk",
            new DateOnly(2020, 2, 1), O("FIN").Id, EmploymentBasis.Permanent);
        Add(e012, "Accounts", "ACO", "Grade C");

        // 013 – HR Officer
        var e013 = Employee.Create(13, "Sanduni Ratnasiri", "S. Ratnasiri", CallingTitle.Miss, "Sanduni",
            new DateOnly(1993, 7, 11), Gender.Female, "sanduni.r@altusvera.lk",
            new DateOnly(2020, 5, 15), O("HR").Id, EmploymentBasis.Permanent);
        Add(e013, "Human Resources", "HRO", "Grade C");

        // 014 – Sales Executive
        var e014 = Employee.Create(14, "Thilina Abeywickrama", "T. Abeywickrama", CallingTitle.Mr, "Thilina",
            new DateOnly(1987, 10, 9), Gender.Male, "thilina.a@altusvera.lk",
            new DateOnly(2017, 11, 1), O("SLS").Id, EmploymentBasis.Permanent);
        Add(e014, "Sales", "SEX", "Grade B");

        // 015 – Sales Officer
        var e015 = Employee.Create(15, "Iresha Liyanage", "I. Liyanage", CallingTitle.Miss, "Iresha",
            new DateOnly(1994, 4, 16), Gender.Female, "iresha.l@altusvera.lk",
            new DateOnly(2021, 1, 4), O("SLS").Id, EmploymentBasis.Permanent);
        Add(e015, "Sales", "SOF", "Grade D");

        // 016 – Sales Officer
        var e016 = Employee.Create(16, "Buddhika Samarakoon", "B. Samarakoon", CallingTitle.Mr, "Buddhika",
            new DateOnly(1995, 3, 28), Gender.Male, "buddhika.s@altusvera.lk",
            new DateOnly(2021, 6, 1), O("SLS").Id, EmploymentBasis.Permanent);
        Add(e016, "Sales", "SOF", "Grade D");

        // 017 – Administrative Officer
        var e017 = Employee.Create(17, "Manel Wijesinghe", "M. Wijesinghe", CallingTitle.Mrs, "Manel",
            new DateOnly(1986, 8, 24), Gender.Female, "manel.w@altusvera.lk",
            new DateOnly(2016, 7, 1), O("OPS").Id, EmploymentBasis.Permanent);
        Add(e017, "Administration", "ADM", "Grade C");

        // 018 – Procurement Officer
        var e018 = Employee.Create(18, "Suresh Rodrigo", "S. Rodrigo", CallingTitle.Mr, "Suresh",
            new DateOnly(1990, 2, 7), Gender.Male, "suresh.r@altusvera.lk",
            new DateOnly(2019, 10, 1), O("OPS").Id, EmploymentBasis.Permanent);
        Add(e018, "Procurement", "PRO", "Grade C");

        // 019 – Junior Software Engineer (Contract)
        var e019 = Employee.Create(19, "Sachini Herath", "S. Herath", CallingTitle.Miss, "Sachini",
            new DateOnly(1998, 5, 20), Gender.Female, "sachini.h@altusvera.lk",
            new DateOnly(2023, 3, 6), O("IT").Id, EmploymentBasis.Contract);
        Add(e019, "Software Development", "JSE", "Grade E");

        // 020 – Payroll Officer
        var e020 = Employee.Create(20, "Amara Bandara", "A. Bandara", CallingTitle.Miss, "Amara",
            new DateOnly(1991, 11, 15), Gender.Female, "amara.b@altusvera.lk",
            new DateOnly(2020, 8, 3), O("HR").Id, EmploymentBasis.Permanent);
        Add(e020, "Payroll", "HRO", "Grade C");

        db.Employees.AddRange(employees.Select(x => x.emp));
        await db.SaveChangesAsync();

        // Update work details (dept, designation, grade, epf, etc.)
        var salaries = new decimal[] {
            350000, 300000, 320000, 180000, 200000, 195000, 150000,  95000,
             90000, 155000, 175000, 120000, 115000, 185000,  95000,  90000,
            125000, 130000,  75000, 118000
        };

        var epfNos = new string[] {
            "EPF001001", "EPF001002", "EPF001003", "EPF001004", "EPF001005",
            "EPF001006", "EPF001007", "EPF001008", "EPF001009", "EPF001010",
            "EPF001011", "EPF001012", "EPF001013", "EPF001014", "EPF001015",
            "EPF001016", "EPF001017", "EPF001018", "EPF001019", "EPF001020"
        };

        for (int i = 0; i < employees.Count; i++)
        {
            var (emp, deptId, desigId, gradeId) = employees[i];
            var salary  = salaries[i];
            var epfNo   = epfNos[i];
            var isEPF   = salary < 300000; // top earners may be excluded, simplification
            emp.Update(
                epfNo, true,
                emp.FullName, emp.NameWithInitials, emp.CallingTitle, emp.CallingName,
                null, null,
                emp.DateOfBirth, emp.Gender, $"NIC{emp.StaffNo:D9}V", null,
                null, null, null, null,
                MaritalStatus.Single, null,
                "Colombo, Sri Lanka", "Colombo, Sri Lanka",
                $"+9477{emp.StaffNo:D7}", null, null, null,
                emp.WorkEmail, null,
                null, null, null, null, null, null, null, null,
                emp.JoinedDate, gradeId, desigId,
                emp.Basis, null, null,
                ProbationStatus.Confirmed, null, null,
                emp.OrgUnitId, null, StaffCategory.OfficeStaff,
                deptId, null, null, null,
                EmployeeShiftType.Shift, null, PunchMode.LastOut,
                false, null, EmploymentStatus.Active,
                gradeId, SalaryMethod.ShopAndOffice, PaymentMethod.BankTransfer,
                false, false, false, OTMethod.Auto,
                false, null, null, null,
                false, false, false, false, null, null, salary,
                null, null, null,
                isEPF, isEPF, false,
                null, false, null);
        }
        await db.SaveChangesAsync();

        // Bank Accounts
        var bankNames = new[] { "Commercial Bank", "BOC", "Sampath Bank", "HNB", "People's Bank",
                                 "NDB", "DFCC", "Seylan", "NSB", "Pan Asia",
                                 "Commercial Bank", "BOC", "Sampath Bank", "HNB", "People's Bank",
                                 "NDB", "DFCC", "Seylan", "NSB", "Pan Asia" };
        var empIds = await db.Employees.OrderBy(e => e.StaffNo).Select(e => e.Id).ToListAsync();
        for (int i = 0; i < empIds.Count; i++)
        {
            db.EmployeeBankAccounts.Add(EmployeeBankAccount.Create(
                empIds[i], bankNames[i], "Colombo", $"1234{empIds[i]:D6}", "Savings"));
        }
        await db.SaveChangesAsync();

        // Leave Entitlements (current year)
        var year      = DateTime.Today.Year;
        var yearStart = new DateOnly(year, 1, 1);
        var yearEnd   = new DateOnly(year, 12, 31);
        var alId      = leaveTypes.First(l => l.Code == "AL").Id;
        var slId      = leaveTypes.First(l => l.Code == "SL").Id;
        var clId      = leaveTypes.First(l => l.Code == "CL").Id;

        foreach (var empId in empIds)
        {
            db.LeaveEntitlements.Add(LeaveEntitlement.Create(empId, alId, yearStart, yearEnd, 14));
            db.LeaveEntitlements.Add(LeaveEntitlement.Create(empId, slId, yearStart, yearEnd, 7));
            db.LeaveEntitlements.Add(LeaveEntitlement.Create(empId, clId, yearStart, yearEnd, 7));
        }
        await db.SaveChangesAsync();

        // Sample Leave Applications
        var leaveData = new (int empIdx, string code, DateOnly date, decimal days)[]
        {
            (0, "AL", new DateOnly(year, 1, 10), 1),
            (1, "SL", new DateOnly(year, 2, 5),  1),
            (2, "CL", new DateOnly(year, 2, 14), 1),
            (3, "AL", new DateOnly(year, 3, 3),  2),
            (4, "SL", new DateOnly(year, 3, 18), 1),
            (5, "AL", new DateOnly(year, 4, 7),  3),
            (6, "CL", new DateOnly(year, 4, 22), 1),
            (7, "SL", new DateOnly(year, 5, 6),  1),
            (8, "AL", new DateOnly(year, 5, 20), 1),
            (9, "CL", new DateOnly(year, 6, 3),  1),
        };

        foreach (var (idx, code, date, days) in leaveData)
        {
            var ltId = leaveTypes.First(l => l.Code == code).Id;
            var lv   = Leave.Apply(empIds[idx], ltId, date, days, null, "Personal reasons");
            lv.Approve("admin");
            db.Leaves.Add(lv);
        }
        await db.SaveChangesAsync();
    }

    // ── Attendance ────────────────────────────────────────────────────────────

    private static async Task SeedAttendanceAsync(AppDbContext db, ILogger logger)
    {
        if (await db.TimeLogs.AnyAsync()) return;

        logger.LogInformation("Seeding attendance data...");

        var empIds = await db.Employees.OrderBy(e => e.StaffNo).Select(e => e.Id).ToListAsync();
        var today  = DateOnly.FromDateTime(DateTime.Today);
        var logs   = new List<TimeLog>();

        // Generate 60 days of attendance for all employees
        for (int dayOffset = 59; dayOffset >= 0; dayOffset--)
        {
            var date = today.AddDays(-dayOffset);
            if (date.DayOfWeek == DayOfWeek.Saturday || date.DayOfWeek == DayOfWeek.Sunday) continue;

            foreach (var empId in empIds)
            {
                // 90% attendance rate
                var rng = (empId * 31 + dayOffset * 7) % 10;
                if (rng == 0) continue; // absent

                // In time: 08:30-09:20 (some late)
                var inMinutes  = 510 + (empId * 3 + dayOffset * 2) % 50;
                var outMinutes = 1020 + (empId * 5 + dayOffset * 3) % 60; // 17:00-18:00

                var inDt  = date.ToDateTime(new TimeOnly(inMinutes / 60, inMinutes % 60));
                var outDt = date.ToDateTime(new TimeOnly(outMinutes / 60, outMinutes % 60));

                logs.Add(TimeLog.Create(inDt,  "In",  "M001", empId.ToString(), empId));
                logs.Add(TimeLog.Create(outDt, "Out", "M001", empId.ToString(), empId));
            }
        }

        db.TimeLogs.AddRange(logs);
        await db.SaveChangesAsync();
    }

    // ── Payroll ───────────────────────────────────────────────────────────────

    private static async Task SeedPayrollAsync(AppDbContext db, ILogger logger)
    {
        if (await db.PayrollBatches.AnyAsync()) return;

        logger.LogInformation("Seeding payroll data...");

        var empData = await db.Employees.AsNoTracking()
            .OrderBy(e => e.StaffNo)
            .Select(e => new { e.Id, e.BasicSalary, e.EPF, e.ETF, e.Payee })
            .ToListAsync();

        var year = DateTime.Today.Year;

        for (int month = 1; month <= Math.Min(DateTime.Today.Month, 10); month++)
        {
            var batch = PayrollBatch.Create($"PB-{year}-{month:D2}", year, month);
            db.PayrollBatches.Add(batch);
            await db.SaveChangesAsync();

            foreach (var emp in empData)
            {
                var basic      = emp.BasicSalary;
                var allowances = basic * 0.10m;                       // 10% transport/meal
                var gross      = basic + allowances;
                var epfEmp     = emp.EPF ? Math.Round(gross * 0.08m, 2) : 0;
                var epfEmpr    = emp.EPF ? Math.Round(gross * 0.12m, 2) : 0;
                var etf        = emp.ETF ? Math.Round(gross * 0.03m, 2) : 0;
                var tax        = emp.Payee ? Math.Round(Math.Max(0, (gross - 100000) * 0.06m), 2) : 0;

                var entry = PayrollEntry.Create(
                    batch.Id, emp.Id,
                    basic, allowances,
                    epfEmp, epfEmpr, etf,
                    tax, 0, 0, 0, 0);

                db.PayrollEntries.Add(entry);
            }
            await db.SaveChangesAsync();
        }
    }
}
