import React from 'react';
import { View } from 'react-native';
import Svg, { Rect, Circle, Path, G, Defs, LinearGradient, Stop } from 'react-native-svg';
import { PillShape } from '../types';

interface PillVisualProps {
  shape?: PillShape;
  primaryColor?: string;
  accentColor?: string;
  size?: number;
}

export const PillVisual: React.FC<PillVisualProps> = ({
  shape = 'capsule',
  primaryColor = '#0D665C',
  accentColor = '#FFFFFF',
  size = 54,
}) => {
  if (shape === 'round') {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox="0 0 60 60">
          <Defs>
            <LinearGradient id="roundGrad" x1="10" y1="8" x2="50" y2="52" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={primaryColor} />
              <Stop offset="1" stopColor="#D7E2DF" />
            </LinearGradient>
          </Defs>
          <Circle cx="30" cy="30" r="22" fill="url(#roundGrad)" stroke="#CBD5E1" strokeWidth="2" />
          <Path d="M16 30H44" stroke={accentColor || '#94A3B8'} strokeWidth="2.5" strokeLinecap="round" />
          <Path d="M21 17C24 14 31 13 36 15" stroke="rgba(255,255,255,0.65)" strokeWidth="3" strokeLinecap="round" />
        </Svg>
      </View>
    );
  }

  if (shape === 'oval') {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox="0 0 60 60">
          <G transform="rotate(-24 30 30)">
            <Rect
              x="9"
              y="18"
              width="42"
              height="24"
              rx="12"
              fill={primaryColor}
              stroke={accentColor}
              strokeWidth="2"
            />
            <Path
              d="M17 24H37"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </G>
        </Svg>
      </View>
    );
  }

  // Default 3D-style two-tone capsule matching Reference Image 1 (green + white capsule!)
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <G transform="rotate(-28 32 32)">
          {/* Soft drop shadow */}
          <Rect x="9" y="21" width="46" height="24" rx="12" fill="rgba(13,102,92,0.12)" />
          {/* Left half (white/accent) */}
          <Path
            d="M21 19H32V43H21C14.3726 43 9 37.6274 9 31C9 24.3726 14.3726 19 21 19Z"
            fill={accentColor || '#FFFFFF'}
            stroke="#D6E4DF"
            strokeWidth="1.5"
          />
          {/* Right half (emerald teal) */}
          <Path
            d="M32 19H43C49.6274 19 55 24.3726 55 31C55 37.6274 49.6274 43 43 43H32V19Z"
            fill={primaryColor || '#0D665C'}
          />
          {/* Top glossy highlight */}
          <Path
            d="M16 25H46"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </G>
      </Svg>
    </View>
  );
};
