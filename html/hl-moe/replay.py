"""Rebuild lineage.json beside this file. Run from the hl-moe root after evolution/build.ps1."""
import json
from pathlib import Path
from struct import iter_unpack
import sys

sys.path.insert(0, str(Path("evolution").resolve()))
from evolve import LABELS, Replay, Shape, digest, prompts, source, unpack


def main():
    run = Path("results/search/804886")
    frozen = json.loads((run / "freeze.json").read_bytes())
    protocol = json.loads((run / "protocol.json").read_bytes())
    log = run / "lineage.jsonl"
    assert frozen["lineage"] == digest(log)
    assert frozen["protocol"] == digest(run / "protocol.json")
    rows = [json.loads(line) for line in log.read_bytes().splitlines()]

    # Each edit has two possible contributors. Follow the base, the first parent.
    code = frozen["program"]
    path = []
    for row in reversed(rows):
        for rank, (candidate, operation, parents, _) in enumerate(row["rank"], 1):
            if candidate == code:
                path.append((code, operation, rank))
                if operation == "edit":
                    code = parents[0]
                break
        else:
            raise ValueError("Missing first parent")
        if operation == "birth":
            break
    path.reverse()
    assert len(path) == len(rows) == sum(protocol["generations"]) == 74
    assert path[0][1] == "birth" and path[-1][0] == Path("policies/93.bin").read_bytes().hex()
    assert (run / "control/cost.bin").read_bytes() == Path("policies/68.bin").read_bytes()
    path.append((Path("policies/68.bin").read_bytes().hex(), "control", None))

    records = []
    previous = None
    for code, operation, rank in path:
        program = unpack(bytes.fromhex(code))
        changed = [name for i, name in enumerate(LABELS) if previous is None or program[i] != previous[i]]
        records.append(dict(operation=operation, rank=rank, bytes=len(code)//2,
                            code=code, trees=source(program), changed=changed))
        previous = program
    assert records[64]["changed"] == ["keep"]
    assert records[72]["changed"] == ["prefetch"]
    assert records[-1]["changed"] == ["forecast"]

    controls = json.loads((run / "control/valid.json").read_bytes())["rows"]
    trace = Path("data/traces/valid.bin")
    assert digest(trace) == protocol["valid"]
    # Reuse is a property of the routes. Count it without simulating a cache.
    shape = Shape(**protocol["shape"])
    assert shape.unit == 2
    routes = list(iter_unpack(f"<{shape.width}H", trace.read_bytes()))
    window = 16
    unique = repeated = lookups = 0
    for start, length in protocol["valid_ranges"]:
        for i in range((start + window) * shape.layers, (start + length) * shape.layers):
            recent = set().union(*routes[i - window * shape.layers:i:shape.layers])
            unique += len(recent)
            repeated += len(recent.intersection(routes[i]))
            lookups += 1
    print(f"Previous {window} tokens at the same layer: {unique / lookups:.2f} distinct experts "
          f"on average, {repeated:,} of {lookups * shape.width:,} calls repeated.")

    for budget, spec in (("cap12", protocol), ("cap5", protocol["alternate"])):
        snapshot = Path("data") / budget / "valid.snapshot"
        assert digest(snapshot) == spec["snapshots"]["valid"]
        shape = Shape(**spec["shape"])
        groups = protocol["valid_ranges"]
        cases = prompts(groups, shape, 0, len(groups))
        # Validation mode 3 scores every eligible forecast, even with a zero prefetch quota.
        sim = Replay(trace, shape, protocol["profile"], 2, snapshot)
        try:
            programs = [unpack(bytes.fromhex(r["code"])) for r in records]
            scores = sim.score(cases, programs, 3, separate=True)
        finally:
            sim.close()
        for record, parts in zip(records, scores, strict=True):
            totals = {field: sum(r[field] for r in parts) for field in (
                "hits", "demand", "admissions", "prefetched", "useful", "predicted",
                "forecast_demand", "ticks", "prefill_ticks")}
            totals["charged"] = totals.pop("ticks") + totals.pop("prefill_ticks")
            record[budget] = totals
        for record, name in ((records[-2], "winner"), (records[-1], "13")):
            expected = controls[budget][name]["total"]
            assert all(expected[k] == v for k, v in record[budget].items())
    dest = Path(__file__).with_name("lineage.json")
    dest.write_text(json.dumps(records, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print(f"Wrote {len(records)} policies at two capacities. Both endpoints match the archived validation.")


if __name__ == "__main__":
    main()
