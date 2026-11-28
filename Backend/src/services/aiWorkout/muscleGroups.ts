const MUSCLE_ALIASES: Record<string, string[]> = {
  back: [
    "back",
    "lats",
    "middle back",
    "upper back",
    "lower back",
    "trapezius",
  ],
  lats: ["lats"],
  "middle back": ["middle back", "upper back"],
  arms: ["arms", "biceps", "triceps", "forearms"],
  legs: ["legs", "quadriceps", "hamstrings", "glutes", "calves"],
  quads: ["quads", "quadriceps"],
  quadriceps: ["quadriceps", "quads"],
  shoulders: [
    "shoulders",
    "deltoids",
    "front deltoids",
    "side deltoids",
    "rear deltoids",
  ],
  deltoids: ["deltoids", "front deltoids", "side deltoids", "rear deltoids"],
  glute: ["glute", "glutes"],
  hamstring: ["hamstring", "hamstrings"],
  chest: ["chest", "pectorals"],
};

const MUSCLE_PARENT_GROUPS: Record<string, string> = {
  lats: "back",
  "middle back": "back",
  "upper back": "back",
  "lower back": "back",
  trapezius: "back",
  quadriceps: "legs",
  quads: "legs",
  hamstrings: "legs",
  glutes: "legs",
  calves: "legs",
  biceps: "arms",
  triceps: "arms",
  forearms: "arms",
  pectorals: "chest",
  "front deltoids": "shoulders",
  "side deltoids": "shoulders",
  "rear deltoids": "shoulders",
  deltoids: "shoulders",
};

const normalizeMuscle = (muscle: string): string => {
  const normalized = muscle
    .trim()
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .replace(/\s+/g, " ");
  const singularVariants: Record<string, string> = {
    bicep: "biceps",
    tricep: "triceps",
    forearm: "forearms",
    pectoral: "pectorals",
    "front deltoid": "front deltoids",
    "side deltoid": "side deltoids",
    "rear deltoid": "rear deltoids",
    "middle back": "middle back",
    "upper back": "upper back",
    "lower back": "lower back",
    quad: "quadriceps",
    glute: "glutes",
    hamstring: "hamstrings",
    calf: "calves",
    lat: "lats",
  };
  return singularVariants[normalized] ?? normalized;
};

const BROAD_MUSCLE_GROUPS = new Set([
  "back",
  "legs",
  "arms",
  "chest",
  "shoulders",
]);

export const expandMuscleAliases = (muscles: string[]): string[] => [
  ...new Set(
    muscles
      .flatMap((muscle) => {
        const normalized = muscle.trim().toLowerCase().replace(/[_-]/g, " ");
        const grouped = normalized.match(/^([^()]+)\(([^)]+)\)$/); //check structure.- parent (muscles)
        const labels = grouped
          ? [
              grouped[1].trim(),
              ...grouped[2].split(/,|\band\b/).map((part) => part.trim()),
            ]
          : [normalized];
        return labels.flatMap((label) => MUSCLE_ALIASES[label] ?? [label]);
      })
      .filter(Boolean)
  ),
];

/** Expands verified exercise muscles directionally for broad description claims. */
export const expandMuscleCoverage = (muscles: string[]): string[] => {
  const covered = new Set<string>();
  for (const value of muscles) {
    for (const part of value.split(",")) {
      const normalized = normalizeMuscle(part);
      if (!normalized) continue;

      // Broad classifications remain broad; never infer their individual muscles.
      const aliases = BROAD_MUSCLE_GROUPS.has(normalized)
        ? [normalized]
        : expandMuscleAliases([normalized]).map(normalizeMuscle);
      for (const alias of aliases) {
        covered.add(alias);
        const parent = MUSCLE_PARENT_GROUPS[alias];
        if (parent) covered.add(parent);
      }
    }
  }
  return [...covered];
};

export const muscleMatchesPriority = (
  exerciseMuscle: string,
  priority: string
): boolean => {
  const normalizedExercise = exerciseMuscle
    .trim()
    .toLowerCase()
    .replace(/[_-]/g, " ");
  return expandMuscleAliases([priority]).includes(normalizedExercise);
};

export const requiredMuscleComponents = (priority: string): string[] => {
  const normalized = priority.trim().toLowerCase().replace(/[_-]/g, " ");
  const grouped = normalized.match(/^([^()]+)\(([^)]+)\)$/);
  if (!grouped) return [normalized];
  return [
    ...new Set(
      grouped[2]
        .split(/,|\band\b/)
        .map((part) => part.trim())
        .filter(Boolean)
    ),
  ];
};

export const missingCandidatePriorities = (
  priorities: string[],
  candidateMuscles: string[]
): string[] =>
  priorities.flatMap((priority) => {
    const missing = requiredMuscleComponents(priority).filter(
      (component) =>
        !candidateMuscles.some((candidateMuscle) =>
          muscleMatchesPriority(candidateMuscle, component)
        )
    );
    return missing.length
      ? [
          `${priority}${priority.includes("(") ? ` (missing: ${missing.join(", ")})` : ""}`,
        ]
      : [];
  });
