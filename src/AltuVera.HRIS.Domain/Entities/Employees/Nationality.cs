using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class Nationality : BaseEntity
{
    public string Name { get; private set; } = string.Empty;

    private Nationality() { }

    public static Nationality Create(string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        return new Nationality { Name = name };
    }

    public void Update(string name) { Name = name; UpdatedAt = DateTime.UtcNow; }
}
