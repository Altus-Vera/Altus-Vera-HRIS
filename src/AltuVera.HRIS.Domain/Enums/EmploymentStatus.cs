namespace AltuVera.HRIS.Domain.Enums;

public enum EmploymentStatus
{
    Active = 1,
    Probation,
    Suspended,
    Resigned,
    Terminated,
    Retired
}

public enum Gender
{
    Male = 1,
    Female,
    Other,
    PreferNotToSay
}

public enum MaritalStatus
{
    Single = 1,
    Married,
    Divorced,
    Widowed
}

public enum EmploymentType
{
    Permanent = 1,
    Contract,
    PartTime,
    Intern,
    Consultant
}
