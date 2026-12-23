import { section, num, count, pick, fmt, type Tool } from "../model.ts"
export const mining: Tool = {
  sections: (v) => [
    section(
      "Mining sample",
      [
        pick("sample", "Observed output", ["Per miner", "All miners"]),
        ...(v.sample === "All miners" ? [] : [count("miners", "Miners", 3, 1)]),
        num("ore", "Dirty ore collected", 12, "units"),
        num("elapsed", "Elapsed time", 90, "s", 0.001),
      ],
      "Measure several cycles after reaching bedrock. Starting values are examples.",
    ),
    section(
      "Processing",
      [
        count("machines", "Centrifuges", 2),
        num("batch", "Processed per machine", 10, "units"),
        num("cycle", "Processing time", 60, "s", 0.001),
      ],
      "Include spin-up and unloading delays in your timed sample.",
    ),
  ],
  solve(v) {
    const rate = ((+v.ore * 60) / +v.elapsed) * (v.sample === "All miners" ? 1 : +v.miners),
      each = (+v.batch * 60) / +v.cycle,
      cap = +v.machines * each,
      gap = rate - cap
    const total = each > 0 ? Math.ceil(rate / each) : 0
    return {
      headline: "Sustained throughput",
      value: fmt(Math.min(rate, cap)) + " / min",
      rows: [
        ["Incoming dirty ore", fmt(rate) + " / min"],
        ["Processing capacity", fmt(cap) + " / min"],
        ["Backlog growth", fmt(Math.max(0, gap)) + " / min"],
        ["Machines needed", each || !rate ? fmt(total) : "Check output"],
      ],
      warning: gap > 0 || !rate,
      advice: [
        !rate
          ? "No ore arrived. Check bedrock, power and the discharge chute before adding processors."
          : !each
            ? "No processing recorded. Check the feed, power and output path, then time another batch."
            : gap > 0
              ? "Processing is the bottleneck. Add " +
                (total - +v.machines) +
                " centrifuge(s) at the measured rate or reduce incoming ore."
              : gap === 0
                ? "Rates are balanced. Buffer short bursts with storage."
                : "Processing has " +
                  fmt(-gap) +
                  " units/min to spare. Check miner uptime before adding machines.",
      ],
      formula:
        "Rate = sample ÷ seconds × 60. The lower of mining and processing rates limits output. Ore varies by cycle. This estimate uses dirty ore only and reveals no region contents.",
    }
  },
}
