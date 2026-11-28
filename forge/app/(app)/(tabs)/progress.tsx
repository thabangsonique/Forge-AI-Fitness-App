import TourCallout from "@/components/tour/TourCallout";
import { AnimatedTabScreen } from "@/components/navigation/TabSlideContext";
import VolumeScreen from "@/components/ui/volumeScreen";
import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import MuscleScreen from "@/components/ui/muscleScreen";
import PrScreen from "@/components/ui/prScreen";
import { useGetUserStatsQuery } from "@/features/api";
import { useTour } from "@/features/tour/useTour";

const perfomanceOptions = [
  { title: "Volume" },
  { title: "Muscle" },
  { title: "PRs" },
];
export default function Statistics() {
  //STATES
  const [isActive, setIsActive] = useState("Volume");

  //QUERIES
  const { data: UserStats, isLoading, isError } = useGetUserStatsQuery();

  //Progressive tour. The AI insight buttons live inside the Muscle tab, so the
  //tour opens that tab for the user instead of asking them to find it.
  const tour = useTour();

  useEffect(() => {
    if (tour.stage === "AI_INSIGHT_INTRO") {
      setIsActive("Muscle");
    }
  }, [tour.stage]);

  // console.log("user stats:", UserStats?.exerciseBreakedown);
  return (
    <AnimatedTabScreen index={3}>
      <SafeAreaView className="flex-1 bg-background px-5 pb-[50px] pt-5">
      {/* header */}
      <View>
        <Text className="text-center text-white">Progress</Text>

        {/* toggle section */}
        <View className="mt-5 flex-row items-center justify-center gap-5">
          {perfomanceOptions.map((option, idx) => (
            <Pressable
              key={idx}
              onPress={() => setIsActive(option.title)}
              className={`${isActive === option.title ? "bg-primary" : "bg-muted/10"} rounded-full px-3 py-2`}
            >
              <Text
                className={`${isActive === option.title ? "text-black" : "text-muted-2"}`}
              >
                {option.title}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* stats section */}

      {/* volume page */}
      <View className="mt-5 flex-1">
        {isActive === "Volume" && (
          <VolumeScreen
            weeklyVolume={UserStats?.totalWeeklyVolume}
            isLoading={isLoading}
            isError={isError}
          />
        )}

        {/* muscle screen - now receives full UserStats for session count validation */}
        {isActive === "Muscle" && (
          <MuscleScreen
            muscleStats={UserStats?.exerciseBreakedown}
            userStats={UserStats}
            isLoading={isLoading}
            isError={isError}
          />
        )}

        {/* PRs screen */}
        {isActive === "PRs" && <PrScreen />}
      </View>

      {/* STAGE 4 - progress orientation. */}
      {tour.stage === "PROGRESS_INTRO" ? (
        <TourCallout
          stepLabel="Step 4 of 5"
          title="Your progress starts here."
          description="Every workout contributes to your training history. This is where you can track your performance, strength improvements and personal records."
          primaryLabel="Got it"
          onPrimary={() => tour.complete("PROGRESS_INTRO")}
          secondaryLabel="Skip"
          onSecondary={() => tour.skip("PROGRESS_INTRO")}
        />
      ) : null}
      </SafeAreaView>
    </AnimatedTabScreen>
  );
}
