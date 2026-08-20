import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

// Same path data as the approved design's inline SVG tab icons.
interface IconProps {
  color: string;
  size?: number;
}

export function TasksIcon({ color, size = 21 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8}>
      <Path d="M4 7h16M4 12h16M4 17h10" strokeLinecap="round" />
    </Svg>
  );
}

export function AddIcon({ color, size = 21 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8}>
      <Path d="M12 5v14M5 12h14" strokeLinecap="round" />
    </Svg>
  );
}

export function ProfileIcon({ color, size = 21 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8}>
      <Circle cx={12} cy={9} r={3.4} />
      <Path d="M5.5 19c1.2-2.7 3.6-4 6.5-4s5.3 1.3 6.5 4" strokeLinecap="round" />
    </Svg>
  );
}
