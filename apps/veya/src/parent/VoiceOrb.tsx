import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, Animated, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';

interface VoiceOrbProps {
  isListening: boolean;
  isSpeaking: boolean;
  statusLabel: string;
  onPress: () => void;
  largeText?: boolean;
}

const BAR_HEIGHTS = [12, 22, 34, 24, 38, 20, 14];

export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  isListening,
  isSpeaking,
  statusLabel,
  onPress,
  largeText = false,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ringAnim = useRef(new Animated.Value(1)).current;
  const barAnims = useRef(BAR_HEIGHTS.map(() => new Animated.Value(0.45))).current;

  useEffect(() => {
    let pulseLoop: Animated.CompositeAnimation | null = null;
    let ringLoop: Animated.CompositeAnimation | null = null;
    const barLoops: Animated.CompositeAnimation[] = [];

    if (isListening || isSpeaking) {
      pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.07,
            duration: 680,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0.98,
            duration: 680,
            useNativeDriver: true,
          }),
        ])
      );
      ringLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(ringAnim, {
            toValue: 1.1,
            duration: 950,
            useNativeDriver: true,
          }),
          Animated.timing(ringAnim, {
            toValue: 1,
            duration: 950,
            useNativeDriver: true,
          }),
        ])
      );
      pulseLoop.start();
      ringLoop.start();

      barAnims.forEach((anim, idx) => {
        const loop = Animated.loop(
          Animated.sequence([
            Animated.timing(anim, {
              toValue: 1,
              duration: 280 + (idx % 4) * 90,
              useNativeDriver: true,
            }),
            Animated.timing(anim, {
              toValue: 0.3,
              duration: 280 + ((idx + 2) % 4) * 90,
              useNativeDriver: true,
            }),
          ])
        );
        barLoops.push(loop);
        loop.start();
      });
    } else {
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
      Animated.timing(ringAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
      barAnims.forEach((anim) => {
        Animated.timing(anim, {
          toValue: 0.55,
          duration: 220,
          useNativeDriver: true,
        }).start();
      });
    }

    return () => {
      pulseLoop?.stop();
      ringLoop?.stop();
      barLoops.forEach((l) => l.stop());
    };
  }, [isListening, isSpeaking, pulseAnim, ringAnim, barAnims]);

  const outerRingColor = isListening ? '#FEE2E2' : VEYA_COLORS.ringOuter;
  const innerRingColor = isListening ? '#FECACA' : VEYA_COLORS.ringInner;
  const coreBg = isListening
    ? VEYA_COLORS.rose
    : isSpeaking
    ? VEYA_COLORS.tealDark
    : VEYA_COLORS.teal;
  const barColor = isListening ? VEYA_COLORS.rose : '#76A79C';

  const renderWaveBars = (reverse = false) => {
    const heights = reverse ? [...BAR_HEIGHTS].reverse() : BAR_HEIGHTS;
    return (
      <View style={styles.waveGroup}>
        {heights.map((h, i) => {
          const anim = barAnims[reverse ? heights.length - 1 - i : i];
          return (
            <Animated.View
              key={`${reverse ? 'r' : 'l'}-${i}`}
              style={[
                styles.waveBar,
                {
                  height: h,
                  backgroundColor: barColor,
                  opacity: isListening || isSpeaking ? 0.95 : 0.6,
                  transform: [{ scaleY: anim }],
                },
              ]}
            />
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.orbRow}>
        {renderWaveBars(false)}

        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel="Tap to talk to VEYA"
          style={({ pressed }) => [
            styles.pressTarget,
            pressed && { transform: [{ scale: 0.96 }] },
          ]}
        >
          <Animated.View
            style={[
              styles.outerRing,
              { backgroundColor: outerRingColor, transform: [{ scale: ringAnim }] },
            ]}
          >
            <Animated.View
              style={[
                styles.innerRing,
                { backgroundColor: innerRingColor, transform: [{ scale: pulseAnim }] },
              ]}
            >
              <View style={[styles.coreOrb, { backgroundColor: coreBg }, VEYA_SHADOWS.orb]}>
                <Ionicons
                  name={isListening ? 'mic-off' : isSpeaking ? 'volume-high' : 'mic'}
                  size={48}
                  color="#FFFFFF"
                />
              </View>
            </Animated.View>
          </Animated.View>
        </Pressable>

        {renderWaveBars(true)}
      </View>

      <Text style={[styles.statusLabel, largeText && styles.statusLabelLarge]}>
        {statusLabel}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  orbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  waveGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    height: 44,
  },
  waveBar: {
    width: 3.5,
    borderRadius: 99,
  },
  pressTarget: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    width: 176,
    height: 176,
    borderRadius: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerRing: {
    width: 142,
    height: 142,
    borderRadius: 71,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coreOrb: {
    width: 108,
    height: 108,
    borderRadius: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusLabel: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '700',
    color: VEYA_COLORS.teal,
    letterSpacing: -0.2,
  },
  statusLabelLarge: {
    fontSize: 20,
  },
});
