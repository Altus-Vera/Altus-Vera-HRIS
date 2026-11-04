namespace AltuVera.HRIS.Domain.Enums;

public enum EmploymentBasis
{
    Permanent = 1,
    Contract,
    Casual
}

public enum ProbationStatus
{
    Probation = 1,
    Confirmed
}

public enum StaffCategory
{
    OfficeStaff = 1,
    Labourer,
    TemporaryLabourer,
    Rep
}

public enum EmployeeShiftType
{
    Shift = 1,
    Roster
}

public enum PunchMode
{
    LastOut = 1,
    SpecificOut
}

public enum SalaryMethod
{
    ShopAndOffice = 1,
    WagesBoard
}

public enum OTMethod
{
    Auto = 1,
    Custom
}

public enum BloodGroup
{
    OPositive = 1,
    BPositive,
    APositive,
    ABPositive,
    ONegative,
    BNegative,
    ANegative,
    ABNegative
}

public enum CallingTitle
{
    Mr = 1,
    Mrs,
    Miss,
    Dr,
    Rev,
    Prof
}
