import { AiWorkoutDraftView, useGetExercisesQuery } from "@/features/api";
import React, { useMemo } from "react";
import { Image, Text, View } from "react-native";

interface GenerateWorkoutProps {
  generatedWorkout: AiWorkoutDraftView;
}

export default function GeneratedWorkout({
  generatedWorkout,
}: GenerateWorkoutProps) {
  //fetch all exercises.
  const { data: catalog } = useGetExercisesQuery();

  //fetch exercise image by ID.
  const imageByExercisesId = useMemo(
    () => new Map(catalog?.map(({ id, image }) => [id, image])),
    [catalog]
  );

  const workout = generatedWorkout?.data?.workout;
  const exercises = workout?.exercises ?? [];

  const formattedDate = new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(generatedWorkout?.data?.createdAt ?? Date.now()));

  return (
    <View className="overflow-hidden rounded-3xl border border-primary/20 bg-muted/10">
      {/* Workout Header */}
      <View className="border-b border-white/10 p-5">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-xs font-bold uppercase tracking-widest text-primary">
            AI Generated Workout
          </Text>
        </View>

        <Text className="text-2xl font-bold text-white">{workout?.name}</Text>

        <Text className="mt-2 text-sm font-semibold text-primary">
          {workout?.description}
        </Text>

        <Text className="mb-2  mt-3 text-sm leading-6 text-muted-2">
          {workout?.estimatedDurationMinutes} mins workout
        </Text>
        <Text className=" text-muted-2">
          {workout.targetMuscles.join(" · ")}
        </Text>
      </View>

      {/* Workout Statistics */}
      <View className="flex-row border-b border-white/10">
        <View className="flex-1 items-center p-4">
          <Text className="text-2xl font-bold text-white">
            {exercises.length}
          </Text>
          <Text className="mt-1 text-xs text-muted-2">Exercises</Text>
        </View>

        <View className="w-px bg-white/10" />

        <View className="flex-1 items-center p-4">
          <Text className="text-2xl font-bold text-white">{formattedDate}</Text>
          <Text className="mt-1 text-xs text-muted-2">Generated</Text>
        </View>
      </View>

      {/* Exercise Breakdown */}
      <View className="p-5">
        <View className="mb-4 flex-row items-center justify-between">
          <Text className="text-lg font-bold text-white">
            Exercise Breakdown
          </Text>

          <Text className="text-xs text-muted-2">{exercises.length} total</Text>
        </View>

        {exercises.length > 0 ? (
          exercises.map((exercise, index) => {
            const imageUri = imageByExercisesId
              .get(exercise.exerciseId)
              ?.trim();

            return (
              <View
                key={exercise.exerciseId || `${exercise.exerciseName}-${index}`}
                className="mb-3 rounded-2xl border border-white/10 bg-white/5 p-4"
              >
                {/* exercise image */}

                <View className="mb-2 h-[80px] w-[80px] overflow-hidden rounded-3xl border border-primary">
                  {" "}
                  <Image
                    source={
                      imageUri
                        ? { uri: imageUri }
                        : require("../../../../assets/images/app-images/logo.png")
                    }

                    resizeMode="contain"
                    className="h-full w-full"
                  />
                </View>

                <Text className="text-base font-bold text-white">
                  {index + 1}. {exercise.exerciseName}
                </Text>

                <Text className="mt-1 text-xs text-primary">
                  {exercise.muscle}
                </Text>

                <View className="mt-4 flex-row justify-between">
                  <View>
                    <Text className="text-xs text-muted-2">Sets</Text>
                    <Text className="mt-1 font-bold text-white">
                      {exercise.sets}
                    </Text>
                  </View>

                  <View>
                    <Text className="text-xs text-muted-2">Reps</Text>
                    <Text className="mt-1 font-bold text-white">
                      {exercise.reps}
                    </Text>
                  </View>

                  <View>
                    <Text className="text-xs text-muted-2">Rest</Text>
                    <Text className="mt-1 font-bold text-white">
                      {exercise.restSeconds}s
                    </Text>
                  </View>
                </View>

                {exercise.coachingTip ? (
                  <View className="mt-4 border-t border-white/10 pt-3">
                    <Text className="text-xs font-bold text-primary">
                      COACHING TIP
                    </Text>
                    <Text className="mt-1 text-sm leading-5 text-muted-2">
                      {exercise.coachingTip}
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })
        ) : (
          <View className="items-center rounded-2xl border border-dashed border-white/20 px-5 py-8">
            <Text className="text-base font-bold text-white">
              No exercises available yet
            </Text>

            <Text className="mt-2 text-center text-sm leading-5 text-muted-2">
              Your workout plan has been created, but no exercises were
              returned. Try generating the workout again.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
