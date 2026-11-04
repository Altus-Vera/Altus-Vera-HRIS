namespace AltuVera.HRIS.Domain.Exceptions;

public class DomainException(string message) : Exception(message);

public class EntityNotFoundException(string entity, object key)
    : DomainException($"{entity} with key '{key}' was not found.");

public class BusinessRuleViolationException(string rule)
    : DomainException($"Business rule violated: {rule}");
