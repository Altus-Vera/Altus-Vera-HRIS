using AltuVera.HRIS.Domain.Common;

namespace AltuVera.HRIS.Domain.Entities.Employees;

public class Grade : BaseEntity
{
    public string Name { get; private set; } = string.Empty;
    public int RankingOrder { get; private set; }

    private Grade() { }

    public static Grade Create(string name, int rankingOrder = 0)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        return new Grade { Name = name, RankingOrder = rankingOrder };
    }

    public void Update(string name, int rankingOrder) { Name = name; RankingOrder = rankingOrder; UpdatedAt = DateTime.UtcNow; }
}
