import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { VEYA_COLORS } from '../theme';

interface VeyaBrandMarkProps {
  size?: number;
  showWordmark?: boolean;
}

export const VeyaBrandMark: React.FC<VeyaBrandMarkProps> = ({
  size = 28,
  showWordmark = true,
}) => {
  return (
    <View style={styles.row}>
      <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <Defs>
          <LinearGradient id="leafLeft" x1="4" y1="6" x2="18" y2="28" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#148073" />
            <Stop offset="1" stopColor="#094D45" />
          </LinearGradient>
          <LinearGradient id="leafRight" x1="18" y1="6" x2="32" y2="28" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#1D9485" />
            <Stop offset="1" stopColor="#0D665C" />
          </LinearGradient>
        </Defs>
        {/* Heart-leaf sprout icon matching Reference Images */}
        <Path
          d="M18 31C18 31 6 24 6 12C6 7.5 9.5 5 13 6.5C15.5 7.6 17.3 10.7 18 14.2"
          stroke="url(#leafLeft)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="rgba(13, 102, 92, 0.14)"
        />
        <Path
          d="M18 31C18 31 30 24 30 12C30 7.5 26.5 5 23 6.5C20.5 7.6 18.7 10.7 18 14.2"
          stroke="url(#leafRight)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="rgba(13, 102, 92, 0.22)"
        />
        <Path
          d="M18 14V31"
          stroke="#0D665C"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </Svg>
      {showWordmark && <Text style={styles.wordmark}>VEYA</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordmark: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 3.4,
    color: VEYA_COLORS.teal,
  },
});
