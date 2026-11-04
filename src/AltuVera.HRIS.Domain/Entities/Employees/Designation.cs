using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class Designation : BaseEntity
{
    public string Title { get; private set; } = string.Empty;
    public string Code { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public int OrgUnitId { get; private set; }

    private Designation() { }

    public static Designation Create(string title, string code, int orgUnitId, string? description = null) =>
        new()
        {
            Title = title,
            Code = code.ToUpperInvariant(),
            OrgUnitId = orgUnitId,
            Description = description
        };

    public void Update(string title, string? description)
    {
        Title = title;
        Description = description;
        UpdatedAt = DateTime.UtcNow;
    }
}
