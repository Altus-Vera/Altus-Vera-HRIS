using AltuVera.HRIS.Domain.Common;
using AltuVera.HRIS.Domain.Enums;
using AltuVera.HRIS.Domain.Events;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class Employee : BaseEntity
{
    // ── Identity ────────────────────────────────────────────────────────────
    public int StaffNo { get; private set; }
    public string? EPFNo { get; private set; }
    public bool IsActive { get; private set; } = true;

    // ── Name ────────────────────────────────────────────────────────────────
    public string EmployeeNumber { get; private set; } = string.Empty;
    public string FullName { get; private set; } = string.Empty;
    public string NameWithInitials { get; private set; } = string.Empty;
    public CallingTitle CallingTitle { get; private set; } = CallingTitle.Mr;
    public string CallingName { get; private set; } = string.Empty;
    public string? MaidenName { get; private set; }
    public string? OtherName { get; private set; }
    public string? ProfilePhotoPath { get; private set; }

    // ── Personal ────────────────────────────────────────────────────────────
    public DateOnly DateOfBirth { get; private set; }
    public Gender Gender { get; private set; }
    public string? NICNo { get; private set; }
    public DateOnly? NICIssuedDate { get; private set; }
    public BloodGroup? BloodGroup { get; private set; }
    public int? NationalityId { get; private set; }
    public string? Race { get; private set; }
    public string? Religion { get; private set; }
    public MaritalStatus MaritalStatus { get; private set; }
    public DateOnly? MarriedDate { get; private set; }
    public string? LivingAddress { get; private set; }
    public string? PermanentAddress { get; private set; }

    // ── Contact ─────────────────────────────────────────────────────────────
    public string? MobilePhone { get; private set; }
    public string? HomePhone { get; private set; }
    public string? OfficePhone { get; private set; }
    public string? OfficeExtNo { get; private set; }
    public string WorkEmail { get; private set; } = string.Empty;
    public string? PersonalEmail { get; private set; }

    // ── Documents ───────────────────────────────────────────────────────────
    public string? PassportNo { get; private set; }
    public DateOnly? PassportIssuedDate { get; private set; }
    public DateOnly? PassportExpiryDate { get; private set; }
    public string? DrivingLicenseNo { get; private set; }
    public DateOnly? DrivingLicenseIssuedDate { get; private set; }
    public DateOnly? DrivingLicenseExpiryDate { get; private set; }
    public string? TINNo { get; private set; }
    public DateOnly? TINIssuedDate { get; private set; }

    // ── Work ────────────────────────────────────────────────────────────────
    public DateOnly JoinedDate { get; private set; }
    public int? GradeId { get; private set; }
    public int? DesignationId { get; private set; }
    public EmploymentBasis Basis { get; private set; } = EmploymentBasis.Permanent;
    public DateOnly? PermanentDate { get; private set; }
    public DateOnly? ContractExpDate { get; private set; }
    public ProbationStatus ProbationStatus { get; private set; } = ProbationStatus.Probation;
    public DateOnly? ProbationExpDate { get; private set; }
    public DateOnly? ProbationConfirmedDate { get; private set; }
    public int OrgUnitId { get; private set; }
    public string? Category { get; private set; }
    public StaffCategory StaffCategory { get; private set; } = StaffCategory.OfficeStaff;
    public int? DepartmentId { get; private set; }
    public int? SubDepartmentId { get; private set; }
    public int? SupervisorId { get; private set; }
    public int? CostCenterId { get; private set; }
    public EmployeeShiftType ShiftType { get; private set; } = EmployeeShiftType.Shift;
    public int? ShiftScheduleId { get; private set; }
    public PunchMode PunchMode { get; private set; } = PunchMode.LastOut;
    public bool IsResigned { get; private set; }
    public DateOnly? ResignedDate { get; private set; }
    public EmploymentStatus Status { get; private set; } = EmploymentStatus.Probation;

    // ── Remuneration ────────────────────────────────────────────────────────
    public int? SalaryGradeId { get; private set; }
    public SalaryMethod SalaryMethod { get; private set; } = SalaryMethod.ShopAndOffice;
    public PaymentMethod PaymentMethod { get; private set; } = PaymentMethod.BankTransfer;
    public bool PayOT { get; private set; }
    public bool PayEarlyOT { get; private set; }
    public bool HolidayOT { get; private set; }
    public OTMethod OTMethod { get; private set; } = OTMethod.Auto;
    public bool CustomOTRate { get; private set; }
    public decimal? OTRate1 { get; private set; }
    public decimal? OTRate2 { get; private set; }
    public decimal? OTRate3 { get; private set; }
    public bool DeductLate { get; private set; }
    public bool DeductNoPay { get; private set; }
    public bool FlexiHours { get; private set; }
    public bool PayAsDailyWage { get; private set; }
    public decimal? DailyWage { get; private set; }
    public int? PayGroupId { get; private set; }
    public decimal BasicSalary { get; private set; }

    // ── Regulatory Compliance ────────────────────────────────────────────────
    public int? TaxTableId { get; private set; }
    public int? MemberStatusDescriptionId { get; private set; }
    public int? OccupationalGradeDescriptionId { get; private set; }
    public bool EPF { get; private set; }
    public bool ETF { get; private set; }
    public bool Payee { get; private set; }

    // ── Access Control ──────────────────────────────────────────────────────
    public string? CardNo { get; private set; }
    public bool AllowWebAccess { get; private set; }
    public string? Username { get; private set; }

    // ── Navigation ──────────────────────────────────────────────────────────
    public ICollection<EmployeeDependent> Dependents { get; private set; } = new List<EmployeeDependent>();
    public ICollection<EmployeeEmergencyContact> EmergencyContacts { get; private set; } = new List<EmployeeEmergencyContact>();
    public ICollection<EmployeeBankAccount> BankAccounts { get; private set; } = new List<EmployeeBankAccount>();
    public ICollection<EmployeeQualification> Qualifications { get; private set; } = new List<EmployeeQualification>();
    public ICollection<EmployeeExperience> Experiences { get; private set; } = new List<EmployeeExperience>();
    public ICollection<EmployeeExpertise> Expertise { get; private set; } = new List<EmployeeExpertise>();
    public ICollection<EmployeeMembership> Memberships { get; private set; } = new List<EmployeeMembership>();
    public ICollection<EmployeeAsset> Assets { get; private set; } = new List<EmployeeAsset>();
    public ICollection<EmployeeAttachment> Attachments { get; private set; } = new List<EmployeeAttachment>();
    public ICollection<EmployeeMisc> MiscActivities { get; private set; } = new List<EmployeeMisc>();

    private Employee() { }

    public static Employee Create(
        int staffNo, string fullName, string nameWithInitials, CallingTitle callingTitle,
        string callingName, DateOnly dateOfBirth, Gender gender, string workEmail,
        DateOnly joinedDate, int orgUnitId, EmploymentBasis basis)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(fullName);
        ArgumentException.ThrowIfNullOrWhiteSpace(workEmail);

        var emp = new Employee
        {
            StaffNo = staffNo,
            FullName = fullName,
            NameWithInitials = nameWithInitials,
            CallingTitle = callingTitle,
            CallingName = callingName,
            DateOfBirth = dateOfBirth,
            Gender = gender,
            WorkEmail = workEmail,
            JoinedDate = joinedDate,
            OrgUnitId = orgUnitId,
            Basis = basis,
            Status = EmploymentStatus.Probation
        };

        emp.AddDomainEvent(new EmployeeCreatedEvent(emp));
        return emp;
    }

    public void Update(
        string? epfNo, bool isActive,
        string fullName, string nameWithInitials, CallingTitle callingTitle, string callingName,
        string? maidenName, string? otherName,
        DateOnly dateOfBirth, Gender gender, string? nicNo, DateOnly? nicIssuedDate,
        BloodGroup? bloodGroup, int? nationalityId, string? race, string? religion,
        MaritalStatus maritalStatus, DateOnly? marriedDate,
        string? livingAddress, string? permanentAddress,
        string? mobilePhone, string? homePhone, string? officePhone, string? officeExtNo,
        string workEmail, string? personalEmail,
        string? passportNo, DateOnly? passportIssuedDate, DateOnly? passportExpiryDate,
        string? drivingLicenseNo, DateOnly? drivingLicenseIssuedDate, DateOnly? drivingLicenseExpiryDate,
        string? tinNo, DateOnly? tinIssuedDate,
        DateOnly joinedDate, int? gradeId, int? designationId,
        EmploymentBasis basis, DateOnly? permanentDate, DateOnly? contractExpDate,
        ProbationStatus probationStatus, DateOnly? probationExpDate, DateOnly? probationConfirmedDate,
        int orgUnitId, string? category, StaffCategory staffCategory,
        int? departmentId, int? subDepartmentId, int? supervisorId, int? costCenterId,
        EmployeeShiftType shiftType, int? shiftScheduleId, PunchMode punchMode,
        bool isResigned, DateOnly? resignedDate, EmploymentStatus status,
        int? salaryGradeId, SalaryMethod salaryMethod, PaymentMethod paymentMethod,
        bool payOT, bool payEarlyOT, bool holidayOT, OTMethod otMethod,
        bool customOTRate, decimal? otRate1, decimal? otRate2, decimal? otRate3,
        bool deductLate, bool deductNoPay, bool flexiHours, bool payAsDailyWage,
        decimal? dailyWage, int? payGroupId, decimal basicSalary,
        int? taxTableId, int? memberStatusDescriptionId, int? occupationalGradeDescriptionId,
        bool epf, bool etf, bool payee,
        string? cardNo, bool allowWebAccess, string? username)
    {
        EPFNo = epfNo; IsActive = isActive;
        FullName = fullName; NameWithInitials = nameWithInitials;
        CallingTitle = callingTitle; CallingName = callingName;
        MaidenName = maidenName; OtherName = otherName;
        DateOfBirth = dateOfBirth; Gender = gender;
        NICNo = nicNo; NICIssuedDate = nicIssuedDate;
        BloodGroup = bloodGroup; NationalityId = nationalityId;
        Race = race; Religion = religion;
        MaritalStatus = maritalStatus; MarriedDate = marriedDate;
        LivingAddress = livingAddress; PermanentAddress = permanentAddress;
        MobilePhone = mobilePhone; HomePhone = homePhone;
        OfficePhone = officePhone; OfficeExtNo = officeExtNo;
        WorkEmail = workEmail; PersonalEmail = personalEmail;
        PassportNo = passportNo; PassportIssuedDate = passportIssuedDate; PassportExpiryDate = passportExpiryDate;
        DrivingLicenseNo = drivingLicenseNo; DrivingLicenseIssuedDate = drivingLicenseIssuedDate; DrivingLicenseExpiryDate = drivingLicenseExpiryDate;
        TINNo = tinNo; TINIssuedDate = tinIssuedDate;
        JoinedDate = joinedDate; GradeId = gradeId; DesignationId = designationId;
        Basis = basis; PermanentDate = permanentDate; ContractExpDate = contractExpDate;
        ProbationStatus = probationStatus; ProbationExpDate = probationExpDate; ProbationConfirmedDate = probationConfirmedDate;
        OrgUnitId = orgUnitId; Category = category; StaffCategory = staffCategory;
        DepartmentId = departmentId; SubDepartmentId = subDepartmentId;
        SupervisorId = supervisorId; CostCenterId = costCenterId;
        ShiftType = shiftType; ShiftScheduleId = shiftScheduleId; PunchMode = punchMode;
        IsResigned = isResigned; ResignedDate = resignedDate; Status = status;
        SalaryGradeId = salaryGradeId; SalaryMethod = salaryMethod; PaymentMethod = paymentMethod;
        PayOT = payOT; PayEarlyOT = payEarlyOT; HolidayOT = holidayOT; OTMethod = otMethod;
        CustomOTRate = customOTRate; OTRate1 = otRate1; OTRate2 = otRate2; OTRate3 = otRate3;
        DeductLate = deductLate; DeductNoPay = deductNoPay; FlexiHours = flexiHours;
        PayAsDailyWage = payAsDailyWage; DailyWage = dailyWage; PayGroupId = payGroupId; BasicSalary = basicSalary;
        TaxTableId = taxTableId; MemberStatusDescriptionId = memberStatusDescriptionId; OccupationalGradeDescriptionId = occupationalGradeDescriptionId;
        EPF = epf; ETF = etf; Payee = payee;
        CardNo = cardNo; AllowWebAccess = allowWebAccess; Username = username;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetProfilePhoto(string path) { ProfilePhotoPath = path; UpdatedAt = DateTime.UtcNow; }

    public void Resign(DateOnly resignedDate)
    {
        IsResigned = true;
        ResignedDate = resignedDate;
        Status = EmploymentStatus.Resigned;
        UpdatedAt = DateTime.UtcNow;
        AddDomainEvent(new EmployeeResignedEvent(Id, resignedDate));
    }
}
