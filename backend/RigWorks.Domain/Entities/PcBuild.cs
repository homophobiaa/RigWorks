namespace RigWorks.Domain.Entities;

public sealed class PcBuild
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string UserId { get; set; }

    /// <summary>Optional spending limit in EUR.</summary>
    public decimal? Budget { get; set; }
    public List<BuildSelection> Selections { get; } = [];
}

public sealed class BuildSelection
{
    public int PcBuildId { get; set; }
    public Enums.ComponentCategory Category { get; set; }
    public int ComponentId { get; set; }
    public int Quantity { get; set; }
    public bool IsCaseFan { get; set; }
}
