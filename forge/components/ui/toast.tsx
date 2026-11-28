import React from "react";
import Toast, { BaseToast } from "react-native-toast-message";

export default function ToastUi() {
  return (
    <Toast
      config={{
        workoutSuccess: (props) => (
          <BaseToast
            {...props}
            style={{
              backgroundColor: "#141611",
              borderWidth: 1,
              borderColor: "#393D30",
              borderLeftColor: "#dae86aff",
              borderLeftWidth: 4,
              borderRadius: 16,
              width: "92%",
            }}
            contentContainerStyle={{
              paddingHorizontal: 14,
            }}
            text1Style={{
              fontSize: 15,
              fontWeight: "700",
              color: "#DAE86A",
            }}
            text2Style={{
              fontSize: 12,
              color: "#FFFFFF",
            }}
          />
        ),
      }}
    />
  );
}
