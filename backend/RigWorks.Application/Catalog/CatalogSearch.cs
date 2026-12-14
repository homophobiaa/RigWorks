using System.Text;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;

namespace RigWorks.Application.Catalog;

/// <summary>
/// Forgiving text search for a catalog small enough to rank in memory. A query is split into
/// words; every word must be found in a product's name, brand or recorded specifications.
/// Words match exactly, as a prefix, inside a longer token, or within a small typing error.
/// </summary>
public static class CatalogSearch
{
    private const double NameWeight = 1.0, BrandWeight = 0.9, SpecWeight = 0.7;
    private const double Exact = 1.0, Prefix = 0.75, Inside = 0.5, Typo = 0.35;

    /// <summary>A product with the tokens it can be found by.</summary>
    public sealed class Document(CatalogItem item)
    {
        public CatalogItem Item { get; } = item;
        internal HashSet<string> Name { get; } = Expand(Words(item.Name));
        internal HashSet<string> Brand { get; } = Expand(Words(item.Brand.Name));
        internal HashSet<string> Spec { get; } = Expand(SpecWords(item));
    }

    /// <param name="Matched">How many query words the product matched.</param>
    public readonly record struct Hit(CatalogItem Item, double Score, int Matched);

    /// <summary>Lower-case words of letters and digits. Punctuation and spacing never matter.</summary>
    public static List<string> Words(string? text)
    {
        var words = new List<string>();
        if (string.IsNullOrEmpty(text)) return words;
        var word = new StringBuilder();
        foreach (var raw in text.Normalize(NormalizationForm.FormKD))
        {
            if (char.IsLetterOrDigit(raw)) word.Append(char.ToLowerInvariant(raw));
            else if (word.Length > 0)
            {
                words.Add(word.ToString());
                word.Clear();
            }
        }
        if (word.Length > 0) words.Add(word.ToString());
        return words;
    }

    // Adds neighbouring words written together ("rtx" "5090" -> "rtx5090", "32" "gb" -> "32gb")
    // and the letter and digit runs of mixed words ("9800x3d" -> "9800"), so spacing is free.
    private static HashSet<string> Expand(List<string> words)
    {
        var tokens = new HashSet<string>(words);
        for (var i = 0; i + 1 < words.Count; i++) tokens.Add(words[i] + words[i + 1]);
        foreach (var word in words)
        {
            var start = 0;
            for (var i = 1; i <= word.Length; i++)
            {
                if (i < word.Length && char.IsDigit(word[i]) == char.IsDigit(word[start])) continue;
                if (i - start >= 2 && i - start < word.Length) tokens.Add(word[start..i]);
                start = i;
            }
        }
        return tokens;
    }

    /// <summary>
    /// Ranks the products that match every word of the query. When none does, falls back to
    /// the products that match most words and reports the result as approximate.
    /// </summary>
    public static (List<Hit> Hits, bool IsApproximate) Rank(IEnumerable<Document> documents, string? query)
    {
        var words = Words(query).Distinct().Take(12).ToArray();
        if (words.Length == 0) return (documents.Select(d => new Hit(d.Item, 0, 0)).ToList(), false);
        var scored = documents.Select(document => Score(document, words)).Where(hit => hit.Matched > 0).ToList();
        var complete = scored.Where(hit => hit.Matched == words.Length).ToList();
        if (complete.Count > 0) return (complete, false);
        if (words.Length == 1) return ([], false);
        var best = scored.Count == 0 ? 0 : scored.Max(hit => hit.Matched);
        return (scored.Where(hit => hit.Matched == best).ToList(), true);
    }

    private static Hit Score(Document document, string[] words)
    {
        double total = 0;
        var matched = 0;
        foreach (var word in words)
        {
            var score = Match(document, word);
            // "ryzen9800" or "asus5090": try the letter and digit halves separately.
            if (score == 0)
            {
                foreach (var split in Splits(word))
                {
                    var left = Half(document, word[..split]);
                    var right = Half(document, word[split..]);
                    if (left > 0 && right > 0) score = Math.Max(score, (left + right) / 2 * 0.9);
                }
            }
            if (score <= 0) continue;
            total += score;
            matched++;
        }
        return new(document.Item, total, matched);
    }

    // Splitting is for words typed together ("ryzen9800"). A lone character proves nothing:
    // "am5" must not match an AM4 product called "Ryzen 5" through "am" and "5".
    private static double Half(Document document, string half)
    {
        if (half.Length < 2) return 0;
        var score = Match(document, half);
        return half.Length >= 3 || score >= SpecWeight * Exact ? score : 0;
    }

    private static IEnumerable<int> Splits(string word)
    {
        for (var i = 1; i < word.Length; i++)
            if (char.IsDigit(word[i]) != char.IsDigit(word[i - 1])) yield return i;
    }

    private static double Match(Document document, string word) =>
        Math.Max(NameWeight * Match(document.Name, word),
            Math.Max(BrandWeight * Match(document.Brand, word), SpecWeight * Match(document.Spec, word)));

    private static double Match(HashSet<string> tokens, string word)
    {
        if (tokens.Contains(word)) return Exact;
        var numeric = word.Any(char.IsDigit);
        // Short fragments would match half the catalog: "5" must be a whole token, "50" too.
        var minimum = numeric ? 3 : 2;
        var best = 0.0;
        foreach (var token in tokens)
        {
            if (word.Length >= minimum && token.StartsWith(word, StringComparison.Ordinal)) return Prefix;
            if (best < Inside && word.Length >= 3 && token.Contains(word, StringComparison.Ordinal)) best = Inside;
            // Model numbers are never guessed: "5080" must not find a 5090.
            else if (best < Typo && !numeric && word.Length >= 4 && !token.Any(char.IsDigit) &&
                     WithinDistance(word, token, word.Length >= 8 ? 2 : 1)) best = Typo;
        }
        return best;
    }

    /// <summary>Optimal string alignment distance (insert, delete, substitute, swap neighbours), capped.</summary>
    internal static bool WithinDistance(string first, string second, int limit)
    {
        if (Math.Abs(first.Length - second.Length) > limit) return false;
        var previous2 = new int[second.Length + 1];
        var previous = new int[second.Length + 1];
        var current = new int[second.Length + 1];
        for (var j = 0; j <= second.Length; j++) previous[j] = j;
        for (var i = 1; i <= first.Length; i++)
        {
            current[0] = i;
            var rowBest = current[0];
            for (var j = 1; j <= second.Length; j++)
            {
                var cost = first[i - 1] == second[j - 1] ? 0 : 1;
                var value = Math.Min(Math.Min(previous[j] + 1, current[j - 1] + 1), previous[j - 1] + cost);
                if (i > 1 && j > 1 && first[i - 1] == second[j - 2] && first[i - 2] == second[j - 1])
                    value = Math.Min(value, previous2[j - 2] + 1);
                current[j] = value;
                rowBest = Math.Min(rowBest, value);
            }
            if (rowBest > limit) return false;
            (previous2, previous, current) = (previous, current, previous2);
        }
        return previous[second.Length] <= limit;
    }

    // What people call each category when they search.
    private static readonly Dictionary<ComponentCategory, string> CategoryWords = new()
    {
        [ComponentCategory.Cpu] = "cpu processor",
        [ComponentCategory.Gpu] = "gpu graphics card video",
        [ComponentCategory.Motherboard] = "motherboard mainboard mobo board",
        [ComponentCategory.Memory] = "ram memory kit",
        [ComponentCategory.Storage] = "storage drive disk",
        [ComponentCategory.PowerSupply] = "psu power supply",
        [ComponentCategory.Case] = "case chassis tower",
        [ComponentCategory.CpuCooler] = "cooler cooling heatsink",
        [ComponentCategory.CaseFan] = "fan fans"
    };

    // Recorded specifications, written the way people type them: "am5", "32gb", "850w", "2tb", "nvme".
    private static List<string> SpecWords(CatalogItem item)
    {
        var text = new StringBuilder(CategoryWords[item.Category]);
        void Add(params object?[] values)
        {
            foreach (var value in values)
                if (value != null) text.Append(' ').Append(value);
        }
        void Amount(int? value, string unit)
        {
            if (value != null) Add($"{value}{unit}");
        }

        if (item.Cpu is { } cpu)
        {
            Add(cpu.Socket);
            Amount(cpu.CoreCount, "core");
            Amount(cpu.ThermalDesignPowerWatts, "w");
        }
        if (item.Motherboard is { } board)
        {
            Add(board.Socket, board.MemoryGeneration, board.FormFactor, Compact(board.FormFactor), CatalogFacets.BoardChipset(item.Name));
            if (board.FormFactor is { } format)
                Add(format.Contains("Micro", StringComparison.OrdinalIgnoreCase) ? "matx" :
                    format.Contains("Mini", StringComparison.OrdinalIgnoreCase) ? "mitx itx" : null);
        }
        if (item.Memory is { } memory)
        {
            Add(memory.Generation);
            Amount(memory.ModuleCount * memory.CapacityPerModuleGiB, "gb");
            Amount(memory.CapacityPerModuleGiB, "gb");
            if (memory.ModuleCount != null && memory.CapacityPerModuleGiB != null)
                Add($"{memory.ModuleCount}x{memory.CapacityPerModuleGiB}gb");
            Add(memory.SpeedMTs);
            Amount(memory.SpeedMTs, "mhz");
            if (memory.CasLatency != null) Add($"cl{memory.CasLatency}");
        }
        if (item.Gpu is { } gpu)
        {
            Add(gpu.Chipset);
            Amount(gpu.MemoryGB, "gb");
            if (gpu.Chipset is { } chipset)
                Add(chipset.Contains("GeForce", StringComparison.OrdinalIgnoreCase) ? "nvidia" :
                    chipset.Contains("Radeon", StringComparison.OrdinalIgnoreCase) ? "amd" :
                    chipset.Contains("Arc", StringComparison.OrdinalIgnoreCase) ? "intel" : null);
        }
        if (item.Storage is { } storage)
        {
            Add(storage.Interface, storage.FormFactor, storage.DriveType);
            Capacity(storage.CapacityGB);
            if (storage.Interface is { } connection)
            {
                if (connection.Contains("PCIe", StringComparison.OrdinalIgnoreCase)) Add("nvme");
                if (connection.Contains("M.2", StringComparison.OrdinalIgnoreCase)) Add("m2");
            }
            if (storage.SpindleRpm != null) Add($"{storage.SpindleRpm}rpm");
        }
        if (item.PowerSupply is { } psu)
        {
            Amount(psu.WattageWatts, "w");
            Add(psu.WattageWatts, psu.FormFactor, psu.Efficiency, "80plus");
            Add(psu.Modularity switch
            {
                null => null,
                var m when m.StartsWith("Full", StringComparison.OrdinalIgnoreCase) => "modular fully",
                var m when m.StartsWith("Semi", StringComparison.OrdinalIgnoreCase) => "modular semi",
                _ => "nonmodular"
            });
        }
        if (item.Case is { } chassis)
        {
            Add(chassis.CaseType);
            foreach (var format in chassis.MotherboardFormFactors ?? []) Add(format, Compact(format));
        }
        if (item.Cooling is { } cooling)
        {
            foreach (var socket in cooling.SupportedSockets ?? []) Add(socket);
            if (cooling.RadiatorSizeMm != null) Add("aio liquid water", $"{cooling.RadiatorSizeMm}mm");
            else if (cooling.HeightMm != null) Add("air tower");
            Amount(cooling.SizeMm, "mm");
            if (cooling.FansPerPack > 1) Add($"{cooling.FansPerPack}pack pack");
            if (cooling.Lighting is { } lighting && !lighting.Equals("None", StringComparison.OrdinalIgnoreCase))
                Add(lighting, "rgb lighting");
            Add(cooling.Connector);
        }
        return Words(text.ToString());

        void Capacity(int? gigabytes)
        {
            if (gigabytes is not { } value) return;
            Add($"{value}gb");
            // Drives are sold in decimal terabytes; 1024 GB is the same shelf label as 1 TB.
            var terabytes = Math.Round(value / 1000m);
            if (terabytes >= 1 && Math.Abs(value - terabytes * 1000) <= 50) Add($"{terabytes:0}tb");
        }
    }

    private static string? Compact(string? value) => value?.Replace(" ", "").Replace("-", "");
}
