import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ActivityItem, FamilyRoomState } from '@shared/types';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';

interface AlertsScreenProps {
  room: FamilyRoomState;
  onAcknowledgeSos: () => Promise<void>;
  onResolveSos: () => Promise<void>;
  onMarkAllRead: () => Promise<void>;
}

export const AlertsScreen: React.FC<AlertsScreenProps> = ({
  room,
  onAcknowledgeSos,
  onResolveSos,
  onMarkAllRead,
}) => {
  const [filter, setFilter] = useState<'all' | 'urgent' | 'voice' | 'meds'>('all');

  const filtered = room.activities.filter((act) => {
    if (filter === 'urgent') return act.isEmergency || act.type === 'dose_missed' || act.type === 'refill';
    if (filter === 'voice') return act.type === 'voice_interaction' || act.type === 'nudge';
    if (filter === 'meds') return act.type === 'dose_taken' || act.type === 'medicine_added' || act.type === 'medicine_updated';
    return true;
  });

  const getIcon = (act: ActivityItem) => {
    if (act.isEmergency || act.type === 'emergency') return { name: 'warning' as const, color: VEYA_COLORS.rose, bg: VEYA_COLORS.roseBg };
    if (act.type === 'dose_taken') return { name: 'checkmark-circle' as const, color: VEYA_COLORS.success, bg: VEYA_COLORS.successBg };
    if (act.type === 'dose_missed') return { name: 'close-circle' as const, color: VEYA_COLORS.rose, bg: VEYA_COLORS.roseBg };
    if (act.type === 'refill') return { name: 'medical' as const, color: VEYA_COLORS.amber, bg: VEYA_COLORS.amberBg };
    if (act.type === 'voice_interaction' || act.type === 'nudge') return { name: 'mic' as const, color: VEYA_COLORS.teal, bg: VEYA_COLORS.tealSoft };
    return { name: 'pulse' as const, color: VEYA_COLORS.teal, bg: VEYA_COLORS.cream };
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Alerts & Live Activity</Text>
          <Text style={styles.subtitle}>
            Real-time log from {room.parentProfile.name}'s phone
          </Text>
        </View>
        {room.unreadAlertCount > 0 && (
          <Pressable onPress={onMarkAllRead} style={styles.readAllBtn}>
            <Text style={styles.readAllText}>Mark Read</Text>
          </Pressable>
        )}
      </View>

      {room.emergency.active && (
        <View style={[styles.sosActiveCard, VEYA_SHADOWS.card]}>
          <View style={styles.sosHeader}>
            <Ionicons name="alert-circle" size={24} color="#FFFFFF" />
            <Text style={styles.sosTitle}>URGENT SOS ACTIVE</Text>
          </View>
          <Text style={styles.sosMessage}>
            {room.emergency.reason || 'Emergency button triggered'} • {room.emergency.timestamp}
          </Text>
          <View style={styles.sosButtonsRow}>
            <Pressable
              onPress={() => Linking.openURL(`tel:${room.parentProfile.phone.replace(/\s+/g, '')}`).catch(() => {})}
              style={styles.sosCallBtn}
            >
              <Ionicons name="call" size={16} color="#FFFFFF" />
              <Text style={styles.sosCallText}>Call Amma</Text>
            </Pressable>
            {!room.emergency.acknowledgedByCaregiver && (
              <Pressable onPress={onAcknowledgeSos} style={styles.sosAckBtn}>
                <Text style={styles.sosAckText}>Acknowledge</Text>
              </Pressable>
            )}
            <Pressable onPress={onResolveSos} style={styles.sosResolveBtn}>
              <Text style={styles.sosResolveText}>Resolve</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Filter Pills */}
      <View style={styles.filterRow}>
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'urgent', label: 'Urgent' },
            { id: 'voice', label: 'Voice' },
            { id: 'meds', label: 'Medicines' },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setFilter(tab.id)}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text style={[styles.filterLabel, active && { color: '#FFFFFF' }]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Activity Feed */}
      <View style={{ gap: 10, marginTop: 12 }}>
        {filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="notifications-off-outline" size={32} color={VEYA_COLORS.muted} />
            <Text style={styles.emptyText}>No alerts in this category.</Text>
          </View>
        ) : (
          filtered.map((act) => {
            const ic = getIcon(act);
            return (
              <View
                key={act.id}
                style={[
                  styles.logCard,
                  act.isEmergency && styles.logCardEmergency,
                  VEYA_SHADOWS.card,
                ]}
              >
                <View style={[styles.logIconBox, { backgroundColor: ic.bg }]}>
                  <Ionicons name={ic.name} size={20} color={ic.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.logTop}>
                    <Text style={styles.logTitle}>{act.title}</Text>
                    <Text style={styles.logTime}>{act.timeFormatted}</Text>
                  </View>
                  <Text style={styles.logMessage}>{act.message}</Text>
                  {Boolean(act.details) && (
                    <Text style={styles.logDetails}>{act.details}</Text>
                  )}
                </View>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 96,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 23,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  subtitle: {
    fontSize: 13,
    color: VEYA_COLORS.muted,
    marginTop: 2,
  },
  readAllBtn: {
    backgroundColor: VEYA_COLORS.tealSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  readAllText: {
    fontSize: 12,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
  },
  sosActiveCard: {
    backgroundColor: VEYA_COLORS.rose,
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
  },
  sosHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sosTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  sosMessage: {
    color: '#FEE2E2',
    fontSize: 13.5,
    marginTop: 6,
    fontWeight: '600',
  },
  sosButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  sosCallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#7F1D1D',
    paddingVertical: 10,
    borderRadius: 12,
  },
  sosCallText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  sosAckBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  sosAckText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  sosResolveBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  sosResolveText: {
    color: VEYA_COLORS.roseDark,
    fontWeight: '900',
    fontSize: 13,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: VEYA_COLORS.white,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  filterPillActive: {
    backgroundColor: VEYA_COLORS.teal,
    borderColor: VEYA_COLORS.teal,
  },
  filterLabel: {
    fontSize: 12.5,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  emptyCard: {
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  emptyText: {
    fontSize: 14,
    color: VEYA_COLORS.muted,
    fontWeight: '600',
  },
  logCard: {
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    flexDirection: 'row',
    gap: 11,
  },
  logCardEmergency: {
    backgroundColor: VEYA_COLORS.roseBg,
    borderColor: VEYA_COLORS.roseBorder,
  },
  logIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  logTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
    flex: 1,
  },
  logTime: {
    fontSize: 11,
    fontWeight: '700',
    color: VEYA_COLORS.muted,
  },
  logMessage: {
    fontSize: 13,
    color: VEYA_COLORS.ink,
    marginTop: 2,
    fontWeight: '600',
  },
  logDetails: {
    fontSize: 11.5,
    color: VEYA_COLORS.muted,
    marginTop: 3,
    lineHeight: 16,
  },
});
