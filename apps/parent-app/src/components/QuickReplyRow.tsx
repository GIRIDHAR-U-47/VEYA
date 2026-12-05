import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';
import { ParentLocaleStrings } from '@shared/i18n';

interface QuickReplyRowProps {
  ui: ParentLocaleStrings;
  onYesTookIt: () => void;
  onNotYet: () => void;
  onWhatIsNext: () => void;
  largeText?: boolean;
}

export const QuickReplyRow: React.FC<QuickReplyRowProps> = ({
  ui,
  onYesTookIt,
  onNotYet,
  onWhatIsNext,
  largeText = false,
}) => {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onYesTookIt}
        style={({ pressed }) => [
          styles.pillCard,
          VEYA_SHADOWS.card,
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: '#22A45D' }]}>
          <Ionicons name="checkmark" size={16} color="#FFFFFF" />
        </View>
        <Text style={[styles.pillText, largeText && styles.pillTextLarge]}>
          {ui.quickYes}
        </Text>
      </Pressable>

      <Pressable
        onPress={onNotYet}
        style={({ pressed }) => [
          styles.pillCard,
          VEYA_SHADOWS.card,
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: '#E59524' }]}>
          <Ionicons name="time" size={16} color="#FFFFFF" />
        </View>
        <Text style={[styles.pillText, largeText && styles.pillTextLarge]}>
          {ui.quickNotYet}
        </Text>
      </Pressable>

      <Pressable
        onPress={onWhatIsNext}
        style={({ pressed }) => [
          styles.pillCard,
          VEYA_SHADOWS.card,
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: VEYA_COLORS.pinkAccent }]}>
          <Ionicons name="help" size={16} color="#FFFFFF" />
        </View>
        <Text style={[styles.pillText, largeText && styles.pillTextLarge]}>
          {ui.quickNext}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 14,
  },
  pillCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: VEYA_COLORS.white,
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    backgroundColor: VEYA_COLORS.creamSoft,
  },
  iconBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: VEYA_COLORS.ink,
    lineHeight: 16,
  },
  pillTextLarge: {
    fontSize: 14.5,
    lineHeight: 19,
  },
});
