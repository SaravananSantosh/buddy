import { View, type ViewStyle } from "react-native";

type BuddyMarkProps = {
  size?: number;
  muted?: boolean;
  color?: string;
  style?: ViewStyle;
};

export function BuddyMark({ size = 46, muted = false, color, style }: BuddyMarkProps) {
  const signal = muted ? "#52666B" : color ?? "#8BE9D0";
  const outer = size;
  const middle = size * 0.66;
  const core = size * 0.28;

  return (
    <View style={[{ width: outer, height: outer }, style]}>
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: outer,
          height: outer,
          borderRadius: outer / 2,
          borderWidth: 1,
          borderColor: signal,
          opacity: 0.24,
        }}
      />
      <View
        style={{
          position: "absolute",
          left: (outer - middle) / 2,
          top: (outer - middle) / 2,
          width: middle,
          height: middle,
          borderRadius: middle / 2,
          borderWidth: 1.5,
          borderColor: signal,
          opacity: 0.58,
        }}
      />
      <View
        style={{
          position: "absolute",
          left: (outer - core) / 2,
          top: (outer - core) / 2,
          width: core,
          height: core,
          borderRadius: core / 2,
          backgroundColor: signal,
          shadowColor: signal,
          shadowOpacity: muted ? 0 : 0.8,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 0 },
        }}
      />
    </View>
  );
}
