import { useFocusEffect } from "expo-router";
import React, { createContext, useCallback, useContext, useRef } from "react";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

type Direction = "left" | "right";

const TabSlideContext = createContext<
  ((index: number) => Direction | null) | null
>(null);

export function TabSlideProvider({ children }: { children: React.ReactNode }) {
  const activeIndex = useRef<number | null>(null);

  const getDirection = useCallback((nextIndex: number) => {
    const previousIndex = activeIndex.current;
    activeIndex.current = nextIndex;

    if (previousIndex === null || previousIndex === nextIndex) {
      return null;
    }

    return nextIndex > previousIndex ? "right" : "left";
  }, []);

  return (
    <TabSlideContext.Provider value={getDirection}>
      {children}
    </TabSlideContext.Provider>
  );
}

export function AnimatedTabScreen({
  index,
  children,
}: {
  index: number;
  children: React.ReactNode;
}) {
  const getDirection = useContext(TabSlideContext);

  if (!getDirection) {
    throw new Error("AnimatedTabScreen must be inside TabSlideProvider");
  }

  const opacity = useSharedValue(1);

  useFocusEffect(
    useCallback(() => {
      const direction = getDirection(index);

      // Don’t animate the first tab shown when the app starts.
      if (direction === null) return;

      // Fade in gently without moving the screen content.
      opacity.value = 0;
      opacity.value = withTiming(1, {
        duration: 260,
        easing: Easing.out(Easing.quad),
      });
    }, [getDirection, index, opacity])
  );

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[{ flex: 1 }, animatedStyle]}>
      {children}
    </Animated.View>
  );
}
