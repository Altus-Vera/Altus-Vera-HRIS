namespace AltuVera.HRIS.Domain.Enums;

public enum PayrollStatus
{
    Draft = 1,
    Processing,
    Processed,
    Approved,
    Paid,
    Cancelled
}

public enum LoanStatus
{
    Active = 1,
    Completed,
    Defaulted,
    Cancelled
}

public enum PaymentMethod
{
    BankTransfer = 1,
    Cash,
    Cheque
}
