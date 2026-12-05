import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Linking,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FamilyRoomState } from '@shared/types';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';

interface ParentSosScreenProps {
  room: FamilyRoomState;
  onTriggerSos: (reason: string) => Promise<void>;
  onResolveSos: () => Promise<void>;
  onBackHome: () => void;
  largeText?: boolean;
}

const SYMPTOM_SHORTCUTS = [
  { id: 'dizzy', label: 'Feeling Dizzy', icon: 'warning' as const, reason: 'Feeling dizzy and unsteady' },
  { id: 'chest', label: 'Chest Discomfort', icon: 'heart' as const, reason: 'Chest discomfort or breathlessness' },
  { id: 'fall', label: 'Had a Fall / Pain', icon: 'medkit' as const, reason: 'Fell down or experiencing pain' },
  { id: 'call', label: 'Call Me Now', icon: 'call' as const, reason: 'Needs caregiver to call immediately' },
];

export const ParentSosScreen: React.FC<ParentSosScreenProps> = ({
  room,
  onTriggerSos,
  onResolveSos,
  onBackHome,
  largeText = false,
}) => {
  const [holding, setHolding] = useState(false);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState(2);
  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 750, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    };
  }, []);

  const startHold = () => {
    if (room.emergency.active) return;
    setHolding(true);
    let remaining = 2;
    setHoldSecondsLeft(remaining);
    holdTimerRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (holdTimerRef.current) clearInterval(holdTimerRef.current);
        setHolding(false);
        onTriggerSos('SOS Button Held by Parent');
      } else {
        setHoldSecondsLeft(remaining);
      }
    }, 850);
  };

  const cancelHold = () => {
    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    setHolding(false);
    setHoldSecondsLeft(2);
  };

  const callPhone = (phone: string) => {
    const clean = phone.replace(/\s+/g, '');
    Linking.openURL(`tel:${clean}`).catch(() => {});
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topRow}>
        <Pressable onPress={onBackHome} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={VEYA_COLORS.teal} />
          <Text style={styles.backBtnText}>Back Home</Text>
        </Pressable>
      </View>

      {room.emergency.active ? (
        <View style={[styles.activeEmergencyCard, VEYA_SHADOWS.card]}>
          <View style={styles.activeBadge}>
            <Ionicons name="alert-circle" size={20} color="#FFFFFF" />
            <Text style={styles.activeBadgeText}>EMERGENCY ALERT SENT</Text>
          </View>
          <Text style={[styles.activeTitle, largeText && { fontSize: 28 }]}>
            Help is on the way, {room.parentProfile.honorific}!
          </Text>
          <Text style={styles.activeSubtitle}>
            {room.caregiverProfile.name} was notified at {room.emergency.timestamp || 'just now'}.
            {room.emergency.acknowledgedByCaregiver
              ? ` ${room.caregiverProfile.name} has seen your alert and is calling you!`
              : ' Please sit comfortably and breathe slowly.'}
          </Text>
          {room.emergency.reason && (
            <View style={styles.reasonPill}>
              <Text style={styles.reasonText}>Reason: {room.emergency.reason}</Text>
            </View>
          )}
          <Pressable
            onPress={onResolveSos}
            style={({ pressed }) => [styles.safeBtn, pressed && { opacity: 0.9 }]}
          >
            <Ionicons name="checkmark-circle" size={24} color={VEYA_COLORS.success} />
            <Text style={styles.safeBtnText}>I am Safe Now</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.sosHeroCard}>
          <Text style={[styles.heroTitle, largeText && { fontSize: 28 }]}>
            Need Urgent Help?
          </Text>
          <Text style={styles.heroSub}>
            Press and hold the SOS button for 2 seconds, or tap a symptom below to alert{' '}
            {room.caregiverProfile.name} immediately.
          </Text>

          <Animated.View style={{ transform: [{ scale: pulseAnim }], marginVertical: 18 }}>
            <Pressable
              onPressIn={startHold}
              onPressOut={cancelHold}
              onLongPress={() => onTriggerSos('Long-press SOS Alert')}
              style={({ pressed }) => [
                styles.sosRingOuter,
                pressed && { transform: [{ scale: 0.96 }] },
              ]}
            >
              <View style={[styles.sosButton, holding && { backgroundColor: '#991B1B' }]}>
                <Ionicons name="call" size={40} color="#FFFFFF" />
                <Text style={styles.sosBtnMain}>
                  {holding ? `HOLD (${holdSecondsLeft}s)` : 'HOLD FOR SOS'}
                </Text>
                <Text style={styles.sosBtnHint}>Alerts {room.caregiverProfile.name}</Text>
              </View>
            </Pressable>
          </Animated.View>

          <Pressable
            onPress={() => onTriggerSos('Quick Tap Emergency SOS')}
            style={({ pressed }) => [styles.instantSosBtn, pressed && { opacity: 0.85 }]}
          >
            <Ionicons name="flash" size={18} color="#FFFFFF" />
            <Text style={styles.instantSosText}>Send Instant SOS Alert Now</Text>
          </Pressable>
        </View>
      )}

      {/* Quick Symptom Triggers */}
      <Text style={styles.sectionLabel}>TELL {room.caregiverProfile.name.toUpperCase()} WHAT HAPPENED</Text>
      <View style={styles.symptomGrid}>
        {SYMPTOM_SHORTCUTS.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => onTriggerSos(item.reason)}
            style={({ pressed }) => [
              styles.symptomCard,
              VEYA_SHADOWS.card,
              pressed && { backgroundColor: VEYA_COLORS.roseBg },
            ]}
          >
            <View style={styles.symptomIcon}>
              <Ionicons name={item.icon} size={22} color={VEYA_COLORS.rose} />
            </View>
            <Text style={[styles.symptomLabel, largeText && { fontSize: 16 }]}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Direct Call Contacts */}
      <Text style={styles.sectionLabel}>DIRECT PHONE CALLS</Text>
      <View style={styles.contactsList}>
        <Pressable
          onPress={() => callPhone(room.caregiverProfile.phone)}
          style={[styles.contactCard, VEYA_SHADOWS.card]}
        >
          <View style={styles.contactLeft}>
            <View style={[styles.contactAvatar, { backgroundColor: VEYA_COLORS.tealSoft }]}>
              <Ionicons name="person" size={22} color={VEYA_COLORS.teal} />
            </View>
            <View>
              <Text style={styles.contactName}>
                {room.caregiverProfile.name} ({room.caregiverProfile.relation})
              </Text>
              <Text style={styles.contactPhone}>{room.caregiverProfile.phone}</Text>
            </View>
          </View>
          <View style={styles.callChip}>
            <Ionicons name="call" size={18} color="#FFFFFF" />
            <Text style={styles.callChipText}>Call</Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => callPhone(room.doctor.phone)}
          style={[styles.contactCard, VEYA_SHADOWS.card]}
        >
          <View style={styles.contactLeft}>
            <View style={[styles.contactAvatar, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="medkit" size={22} color={VEYA_COLORS.amber} />
            </View>
            <View>
              <Text style={styles.contactName}>{room.doctor.name}</Text>
              <Text style={styles.contactPhone}>{room.doctor.clinic}</Text>
            </View>
          </View>
          <View style={[styles.callChip, { backgroundColor: VEYA_COLORS.teal }]}>
            <Ionicons name="call" size={18} color="#FFFFFF" />
            <Text style={styles.callChipText}>Call</Text>
          </View>
        </Pressable>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 110,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: VEYA_COLORS.white,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: VEYA_COLORS.teal,
  },
  sosHeroCard: {
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 28,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: VEYA_COLORS.roseBorder,
    marginBottom: 20,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
    textAlign: 'center',
  },
  heroSub: {
    marginTop: 6,
    fontSize: 14,
    color: VEYA_COLORS.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  sosRingOuter: {
    width: 192,
    height: 192,
    borderRadius: 96,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FCA5A5',
  },
  sosButton: {
    width: 158,
    height: 158,
    borderRadius: 79,
    backgroundColor: VEYA_COLORS.rose,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  sosBtnMain: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  sosBtnHint: {
    color: '#FEE2E2',
    fontSize: 12,
    fontWeight: '600',
  },
  instantSosBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#B91C1C',
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: 16,
    width: '100%',
  },
  instantSosText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  activeEmergencyCard: {
    backgroundColor: VEYA_COLORS.rose,
    borderRadius: 28,
    padding: 22,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#FCA5A5',
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignSelf: 'flex-start',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 999,
    marginBottom: 12,
  },
  activeBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 0.6,
  },
  activeTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
  },
  activeSubtitle: {
    color: '#FEE2E2',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
  },
  reasonPill: {
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderRadius: 12,
    padding: 10,
    marginTop: 12,
  },
  reasonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  safeBtn: {
    marginTop: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  safeBtnText: {
    color: VEYA_COLORS.success,
    fontSize: 16,
    fontWeight: '900',
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 1,
    color: VEYA_COLORS.muted,
    marginBottom: 10,
    marginLeft: 4,
  },
  symptomGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  symptomCard: {
    width: '48.5%',
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: VEYA_COLORS.roseBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  symptomIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: VEYA_COLORS.roseBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symptomLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  contactsList: {
    gap: 10,
  },
  contactCard: {
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  contactLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  contactAvatar: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactName: {
    fontSize: 15,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  contactPhone: {
    fontSize: 13,
    color: VEYA_COLORS.muted,
    marginTop: 2,
  },
  callChip: {
    backgroundColor: VEYA_COLORS.rose,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  callChipText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
