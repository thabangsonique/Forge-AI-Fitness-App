import ChasingDotsLoader from "@/components/ui/animations/chasingDots";
import {
  useDiscardAiWorkoutMutation,
  useGetAiWorkoutDraftQuery,
  useSaveAiWorkoutMutation,
} from "@/features/api";
import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import GeneratedWorkout from "../cards/generatedWorkout";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function WorkoutDraftScreenReview() {
  const [actionError, setActionError] = useState(false);
  const { draftId: rawDraftId } = useLocalSearchParams<{
    draftId?: string | string[];
  }>();

  const router = useRouter();
  const goToWorkouts = () => {
    router.replace("/(app)/(tabs)/workouts");
  };

  //check if draft id is an array.
  const draftId = Array.isArray(rawDraftId) ? rawDraftId[0] : rawDraftId;

  const validDraftId = Boolean(draftId && UUID_PATTERN.test(draftId));

  const {
    data: draft,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetAiWorkoutDraftQuery(draftId ?? "", {
    skip: !validDraftId,
  });

  const [saveAiWorkout, { isLoading: isSaving }] = useSaveAiWorkoutMutation();

  const [discardAiWorkout, { isLoading: isDiscarding }] =
    useDiscardAiWorkoutMutation();

  //approve workout.
  const ApproveWorkout = async () => {
    if (!draftId || isSaving || isDiscarding) return;

    setActionError(false);

    try {
      await saveAiWorkout(draftId).unwrap();

      Toast.show({
        type: "workoutSuccess",
        text1: "Workout approved!",
        text2: "Your workout has been saved successfully.",
        visibilityTime: 3000,
      });
    } catch (error) {
      console.error("Could not save workout draft:", error);

      setActionError(true);
    }
  };

  //discard workout.
  const handleDiscard = async () => {
    if (!draftId || isSaving || isDiscarding) return;

    setActionError(false);

    try {
      await discardAiWorkout(draftId).unwrap();
      goToWorkouts();
    } catch (error) {
      console.error("Could not discard workout draft:", error);
      setActionError(true);
    }
  };

  if (!validDraftId) {
    return <UnavailableDraft onBack={goToWorkouts} />;
  }
  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background">
        <ChasingDotsLoader />
      </SafeAreaView>
    );
  }

  const responseStatus =
    typeof error === "object" && error !== null && "status" in error
      ? error.status
      : undefined;

  if (isError && responseStatus === 404) {
    return <UnavailableDraft onBack={goToWorkouts} />;
  }

  //error apart from 404

  if (isError) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background px-6">
        <Text className="text-center text-white">
          We couldn’t load this workout right now.
        </Text>

        <Pressable
          onPress={() => refetch()}
          className="mt-5 rounded-2xl bg-primary px-5 py-3"
        >
          <Text className="font-bold text-black">Try again</Text>
        </Pressable>

        <Pressable onPress={goToWorkouts} className="mt-4 px-5 py-3">
          <Text className="text-muted-2">Back to workouts</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (!draft) {
    return <UnavailableDraft onBack={goToWorkouts} />;
  }

  return (
    <SafeAreaView className="flex-1 bg-background px-4 pt-5">
      <Text className="mb-4 text-2xl font-bold text-primary">
        Review your workout
      </Text>

      <View className="flex-1">
        <GeneratedWorkout generatedWorkout={draft} />
      </View>

      {actionError && (
        <Text className="mb-3 text-center text-red-400">
          We couldn’t update this draft. Please try again.
        </Text>
      )}

      <Pressable
        disabled={isSaving || isDiscarding}
        onPress={ApproveWorkout}
        className="mt-4 h-14 flex-row items-center justify-center gap-2 rounded-3xl bg-primary"
      >
        <FontAwesome name="check-circle" size={20} color="#0B0C0A" />
        <Text className="font-bold text-black">
          {isSaving ? "Saving..." : "Approve & Save Workout"}
        </Text>
      </Pressable>

      <Pressable
        disabled={isSaving || isDiscarding}
        onPress={handleDiscard}
        className="mb-4 mt-3 h-12 flex-row items-center justify-center rounded-3xl border border-[#393D30] bg-[#191B16]"
      >
        <Text className="font-semibold text-white">
          {isDiscarding ? "Discarding..." : "Discard"}
        </Text>
      </Pressable>
    </SafeAreaView>
  );
}

function UnavailableDraft({ onBack }: { onBack: () => void }) {
  return (
    <SafeAreaView className="flex-1 items-center justify-center bg-background px-6">
      <Text className="text-center text-xl font-bold text-white">
        This draft is no longer available
      </Text>
      <Text className="mt-2 text-center text-muted-2">
        It may have already been saved or discarded.
      </Text>

      <Pressable
        onPress={onBack}
        className="mt-5 rounded-2xl bg-primary px-5 py-3"
      >
        <Text className="font-bold text-black">Back to workouts</Text>
      </Pressable>
    </SafeAreaView>
  );
}
