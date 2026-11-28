import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  expandMuscleAliases,
  expandMuscleCoverage,
  missingCandidatePriorities,
  muscleMatchesPriority,
} from "../muscleGroups";

test("specific primary muscles provide only their broader anatomical coverage", () => {
  const cases = [
    ["hamstrings", "legs"],
    ["quadriceps", "legs"],
    ["glutes", "legs"],
    ["biceps", "arms"],
    ["triceps", "arms"],
    ["lats", "back"],
    ["pectorals", "chest"],
    ["rear deltoids", "shoulders"],
  ];

  for (const [muscle, parent] of cases) {
    assert.ok(expandMuscleCoverage([muscle]).includes(parent), `${muscle} -> ${parent}`);
  }
});

test("normalizes singular, separator, and comma-separated database muscle names", () => {
  assert.ok(expandMuscleCoverage(["front_deltoid", "lower-back"]).includes("shoulders"));
  assert.ok(expandMuscleCoverage(["front_deltoid", "lower-back"]).includes("back"));
  assert.ok(expandMuscleCoverage(["quadriceps, hamstring"]).includes("legs"));
});

test("broad exercise classifications do not imply specific muscle coverage", () => {
  assert.equal(muscleMatchesPriority("legs", "hamstrings"), false);
  assert.equal(muscleMatchesPriority("arms", "biceps"), false);
  assert.equal(muscleMatchesPriority("back", "lats"), false);
  assert.ok(!expandMuscleCoverage(["legs"]).includes("hamstrings"));
  assert.ok(!expandMuscleCoverage(["arms"]).includes("biceps"));
  assert.ok(!expandMuscleCoverage(["back"]).includes("lats"));
});

test("candidate alias expansion and candidate priority checks retain their behavior", () => {
  assert.ok(expandMuscleAliases(["legs"]).includes("hamstrings"));
  assert.equal(missingCandidatePriorities(["hamstrings"], ["legs"]).length, 1);
  assert.equal(missingCandidatePriorities(["legs"], ["hamstrings"]).length, 0);
  assert.deepEqual(
    missingCandidatePriorities(["legs (hamstrings, glutes)"], ["hamstrings"]),
    ["legs (hamstrings, glutes) (missing: glutes)"]
  );
});
