using MediatR;

namespace AltuVera.HRIS.Domain.Common;

public abstract class BaseEvent : INotification
{
    public DateTime OccurredOn { get; } = DateTime.UtcNow;
}
