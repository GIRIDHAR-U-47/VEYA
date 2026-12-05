import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect, Ellipse, G, Text as SvgText } from 'react-native-svg';

export const AmmaAvatar: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <View
    style={{
      width: size,
      height: size,
      borderRadius: size / 2,
      overflow: 'hidden',
      backgroundColor: '#E9DCC3',
      borderWidth: 2,
      borderColor: '#FFFFFF',
    }}
  >
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx="32" cy="32" r="32" fill="#F3E5CE" />
      {/* Warm saree / shoulders */}
      <Path d="M10 62C12 48 20 43 32 43C44 43 52 48 54 62Z" fill="#B5495B" />
      <Path d="M22 44L32 54L42 44" fill="#D9A84E" opacity="0.8" />
      {/* Silver hair bun + crown */}
      <Circle cx="32" cy="14" r="9" fill="#CBD5E1" />
      <Circle cx="32" cy="27" r="15" fill="#E2E8F0" />
      {/* Face */}
      <Circle cx="32" cy="29" r="12.5" fill="#D89E72" />
      {/* Silver hair framing */}
      <Path
        d="M19.5 27C19.5 19 25 15 32 15C39 15 44.5 19 44.5 27C41 22 36.5 20.5 32 20.5C27.5 20.5 23 22 19.5 27Z"
        fill="#E2E8F0"
      />
      {/* Bindi */}
      <Circle cx="32" cy="24.5" r="1.5" fill="#B91C1C" />
      {/* Gentle eyes & warm smile */}
      <Circle cx="27.5" cy="28.5" r="1.3" fill="#1C2A39" />
      <Circle cx="36.5" cy="28.5" r="1.3" fill="#1C2A39" />
      <Path d="M28 34C29.5 36.2 34.5 36.2 36 34" stroke="#7C2D12" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </Svg>
  </View>
);

export const CaregiverAvatar: React.FC<{ size?: number }> = ({ size = 38 }) => (
  <View
    style={{
      width: size,
      height: size,
      borderRadius: size / 2,
      overflow: 'hidden',
      backgroundColor: '#DCE5DC',
      borderWidth: 2,
      borderColor: '#FFFFFF',
    }}
  >
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx="32" cy="32" r="32" fill="#DCE5DC" />
      <Path d="M10 62C12 48 20 43 32 43C44 43 52 48 54 62Z" fill="#0D665C" />
      <Circle cx="32" cy="28" r="12.5" fill="#D4956A" />
      <Path
        d="M19.5 26C19.5 17 24.5 13.5 32 13.5C39.5 13.5 44.5 17 44.5 26C42 21 37.5 19.5 32 19.5C26.5 19.5 22 21 19.5 26Z"
        fill="#1E293B"
      />
      <Circle cx="27.5" cy="28" r="1.3" fill="#1C2A39" />
      <Circle cx="36.5" cy="28" r="1.3" fill="#1C2A39" />
      <Path d="M28 33.5C29.5 35.5 34.5 35.5 36 33.5" stroke="#6B2D1A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </Svg>
  </View>
);

export const CountrysideBackdrop: React.FC = () => (
  <View pointerEvents="none" style={{ width: '100%', height: 74, overflow: 'hidden' }}>
    <Svg width="100%" height="74" viewBox="0 0 400 74" preserveAspectRatio="none">
      {/* Gentle rolling sage hills matching Reference Image 2 */}
      <Path d="M0 44 Q90 18 200 42 T400 32 L400 74 L0 74 Z" fill="#DDE8DF" opacity="0.85" />
      <Path d="M0 54 Q130 34 250 52 T400 48 L400 74 L0 74 Z" fill="#C9DDD2" opacity="0.9" />
      {/* Cozy little home silhouette */}
      <G transform="translate(278, 18)">
        <Path d="M4 22 L24 6 L44 22 Z" fill="#0D665C" />
        <Rect x="8" y="22" width="32" height="22" rx="2" fill="#FFFDF8" stroke="#B9CEC7" strokeWidth="1.5" />
        <Rect x="20" y="30" width="8" height="14" rx="1.5" fill="#0D665C" />
        <Rect x="11" y="26" width="6" height="6" rx="1" fill="#B9CEC7" />
        <Rect x="31" y="26" width="6" height="6" rx="1" fill="#B9CEC7" />
      </G>
      {/* Trees */}
      <Circle cx="342" cy="40" r="10" fill="#8FB8A8" />
      <Rect x="340" y="48" width="4" height="10" fill="#5C7D71" />
      <Circle cx="362" cy="44" r="7" fill="#A6C8BA" />
      <Circle cx="52" cy="46" r="9" fill="#A6C8BA" />
      <Ellipse cx="200" cy="68" rx="180" ry="12" fill="#B9CEC7" opacity="0.35" />
    </Svg>
  </View>
);

export const AdherenceRing: React.FC<{
  percentage: number;
  size?: number;
  strokeWidth?: number;
}> = ({ percentage, size = 104, strokeWidth = 10 }) => {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="#E4ECE8"
        strokeWidth={strokeWidth}
        fill="transparent"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="#0D665C"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        fill="transparent"
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={strokeDashoffset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <SvgText
        x={size / 2}
        y={size / 2 + 7}
        textAnchor="middle"
        fontSize={Math.round(size * 0.23)}
        fontWeight="800"
        fill="#1C2A39"
      >
        {`${clamped}%`}
      </SvgText>
    </Svg>
  );
};
