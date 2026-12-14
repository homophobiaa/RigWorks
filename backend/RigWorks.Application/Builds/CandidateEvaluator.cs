using RigWorks.Application.Catalog;
using static RigWorks.Application.Builds.CheckStatus;

namespace RigWorks.Application.Builds;

/// <summary>How a product would sit in a configuration, from the checks that name it.</summary>
public enum FitStatus
{
    /// <summary>Every check that could run passed. <see cref="CandidateFit.Unverified"/> counts those that could not.</summary>
    Passes,
    /// <summary>No conflict, but at least one check asks for attention.</summary>
    Warning,
    /// <summary>At least one check found a confirmed conflict.</summary>
    Incompatible,
    /// <summary>Checks apply, but none could run because specifications are missing.</summary>
    Unverified,
    /// <summary>Nothing in the configuration is compared with this product yet.</summary>
    NotChecked
}

/// <param name="Summary">The most important finding, in one sentence.</param>
/// <param name="Passed">Checks that ran and passed.</param>
/// <param name="Unverified">Checks that could not run because a specification is missing.</param>
/// <param name="Checks">The checks that name the product, most urgent first. Waiting checks are left out.</param>
public sealed record CandidateFit(FitStatus Status, string Summary, int Passed, int Unverified, CompatibilityCheck[] Checks);

public static class CandidateEvaluator
{
    /// <summary>
    /// Evaluates the configuration as it would be with the candidate: in place of the
    /// current product for a single slot, alongside the others for memory, storage and fans.
    /// The rules are the build evaluator's own; nothing is decided here.
    /// </summary>
    public static CandidateFit Fit(CatalogItem candidate, SelectedPart[] build)
    {
        var sample = new SelectedPart(candidate, 1);
        var existing = Array.Find(build, part => part.Component.Id == candidate.Id);
        var others = build.Where(part => sample.AllowsMultiple
            ? part.Component.Id != candidate.Id
            : part.Component.Category != candidate.Category);
        SelectedPart[] configuration = [.. others, existing ?? sample];
        var checks = BuildEvaluator.Evaluate(configuration, null).Checks
            .Where(check => check.Status != NotApplicable && check.ComponentIds.Contains(candidate.Id))
            .OrderBy(check => Rank(check.Status))
            .ToArray();
        var passed = checks.Count(check => check.Status == Compatible);
        var unverified = checks.Count(check => check.Status == InsufficientData);
        var status = checks.Length == 0 ? FitStatus.NotChecked
            : checks.Any(check => check.Status == Incompatible) ? FitStatus.Incompatible
            : checks.Any(check => check.Status == Warning) ? FitStatus.Warning
            : passed > 0 ? FitStatus.Passes
            : FitStatus.Unverified;
        var summary = checks.Length == 0 ? "Nothing in your build is compared with this part yet." : checks[0].Message;
        return new(status, summary, passed, unverified, checks);
    }

    private static int Rank(CheckStatus status) => status switch
    {
        Incompatible => 0, Warning => 1, Compatible => 2, _ => 3
    };
}
