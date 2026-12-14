using System.Globalization;
using System.Text.RegularExpressions;

namespace RigWorks.Application.Builds;

/// <summary>
/// Reads the free-text clearance note recorded for a case. Most notes only say how the
/// figure was measured ("as shipped", "with the front fans installed"); a few describe a
/// figure that needs parts removed, or a restriction the length alone does not capture.
/// Only the last two are reasons to warn.
/// </summary>
public static partial class ClearanceNotes
{
    public enum Subject { GraphicsCard, Cooler, PowerSupply }

    public enum Kind
    {
        /// <summary>No note applies to this measurement.</summary>
        None,
        /// <summary>The figure describes the case as delivered or in an ordinary layout.</summary>
        Standard,
        /// <summary>The figure is only reached after removing or leaving out parts.</summary>
        RequiresChange,
        /// <summary>The note restricts the part beyond its length ("low-profile cards only").</summary>
        Restriction
    }

    /// <param name="Text">The sentences of the note that concern the measurement, as recorded.</param>
    /// <param name="UpTo">A larger figure the note gives for a changed layout, in millimetres.</param>
    public sealed record Reading(Kind Kind, string? Text, decimal? UpTo);

    public static Reading Read(string? note, Subject subject, decimal limit)
    {
        if (string.IsNullOrWhiteSpace(note)) return new(Kind.None, null, null);
        var sentences = Sentences().Split(note.Trim())
            .Select(s => s.Trim().TrimEnd('.'))
            .Where(s => s.Length > 0 && About(s) == subject)
            .ToArray();
        if (sentences.Length == 0) return new(Kind.None, null, null);

        var clauses = sentences.SelectMany(s => Clauses().Split(s)).Select(c => c.Trim()).Where(c => c.Length > 0).ToArray();
        var recorded = Array.Find(clauses, c => Millimetres(c).Any(value => Math.Abs(value - limit) < 0.5m)) ?? clauses[0];
        var kind = AsDelivered().IsMatch(recorded) ? Kind.Standard
            : Changes().IsMatch(recorded) ? Kind.RequiresChange
            : Restricts().IsMatch(recorded) && !Optional().IsMatch(recorded) ? Kind.Restriction
            : Kind.Standard;
        var larger = clauses.Where(c => !ReferenceEquals(c, recorded))
            .SelectMany(c => UpToFigure().Matches(c).Select(m => decimal.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture)))
            .Where(value => value > limit)
            .DefaultIfEmpty()
            .Max();
        return new(kind, string.Join(". ", sentences), larger == 0 ? null : larger);
    }

    // A sentence that names no part is about the graphics card: the notes come from GPU clearance data.
    private static Subject About(string sentence)
    {
        if (sentence.Contains("psu", StringComparison.OrdinalIgnoreCase) ||
            sentence.Contains("power supply", StringComparison.OrdinalIgnoreCase)) return Subject.PowerSupply;
        return sentence.Contains("cooler", StringComparison.OrdinalIgnoreCase) ? Subject.Cooler : Subject.GraphicsCard;
    }

    private static IEnumerable<decimal> Millimetres(string text) =>
        Figure().Matches(text).Select(m => decimal.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture));

    [GeneratedRegex(@"(?<=\.)\s+")]
    private static partial Regex Sentences();

    [GeneratedRegex(@";\s*|,\s*(?=up to\b|drops to\b)", RegexOptions.IgnoreCase)]
    private static partial Regex Clauses();

    [GeneratedRegex(@"(\d+(?:\.\d+)?)\s*mm", RegexOptions.IgnoreCase)]
    private static partial Regex Figure();

    [GeneratedRegex(@"up to\s+(\d+(?:\.\d+)?)\s*mm", RegexOptions.IgnoreCase)]
    private static partial Regex UpToFigure();

    // "As-shipped, no parts removed" describes the delivered case even though it says "removed".
    [GeneratedRegex(@"as[- ]shipped|no parts removed|standard configuration|\bstock\b", RegexOptions.IgnoreCase)]
    private static partial Regex AsDelivered();

    [GeneratedRegex(@"\b(removed|without|depending|ranges)\b", RegexOptions.IgnoreCase)]
    private static partial Regex Changes();

    [GeneratedRegex(@"\bonly\b|\blimited to\b|\blimits\b", RegexOptions.IgnoreCase)]
    private static partial Regex Restricts();

    // A restriction that only applies once an optional part is added is context, not a warning.
    [GeneratedRegex(@"\bif\b|radiator|fans fit", RegexOptions.IgnoreCase)]
    private static partial Regex Optional();
}
