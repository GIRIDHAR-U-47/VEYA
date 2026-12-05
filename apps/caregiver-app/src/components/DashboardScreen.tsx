import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FamilyRoomState, MedicineItem } from '@shared/types';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';
import { AdherenceRing } from '@shared/components/VeyaIllustrations';
import { PillVisual } from '@shared/components/PillVisual';

interface DashboardScreenProps {
  room: FamilyRoomState;
  onOpenAddModal: () => void;
  onToggleTaken: (med: MedicineItem) => Promise<void>;
  onMarkMissed: (med: MedicineItem) => Promise<void>;
  onDeleteMedicine: (med: MedicineItem) => Promise<void>;
  onNudgeAmma: (med: MedicineItem) => Promise<void>;
  onRestockMedicine: (med: MedicineItem) => Promise<void>;
  onOpenAlertsTab: () => void;
  onOpenVitalsModal: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  room,
  onOpenAddModal,
  onToggleTaken,
  onMarkMissed,
  onDeleteMedicine,
  onNudgeAmma,
  onRestockMedicine,
  onOpenAlertsTab,
  onOpenVitalsModal,
}) => {
  const [showTrendChart, setShowTrendChart] = useState(false);
  const [showAllControls, setShowAllControls] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'All' | 'taken' | 'pending' | 'missed'>('All');

  const total = room.medicines.length;
  const taken = room.medicines.filter((m) => m.status === 'taken').length;
  const pending = room.medicines.filter((m) => m.status === 'pending').length;
  const missed = room.medicines.filter((m) => m.status === 'missed').length;
  const adherencePct = total > 0 ? Math.round((taken / total) * 100) : 100;

  const filteredMeds = room.medicines.filter((m) => {
    const matchStatus = filter === 'All' || m.status === filter;
    const matchSearch =
      !search.trim() ||
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.category.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const moodBadge =
    room.wellness.mood === 'great'
      ? '😊 Great'
      : room.wellness.mood === 'okay'
      ? '😐 Okay'
      : room.wellness.mood === 'not_good'
      ? '😟 Low'
      : '—';

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Title Header matching Reference Image 2 Right Phone */}
      <View style={styles.titleBlock}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Caregiver Dashboard</Text>
          <Text style={styles.subtitle}>Stay connected. Care with confidence.</Text>
        </View>
        <Pressable onPress={onOpenAddModal} style={styles.addBtn}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Add</Text>
        </Pressable>
      </View>

      {/* ADHERENCE TODAY CARD (Exact layout to Reference Image 2 Right Phone!) */}
      <View style={[styles.adherenceCard, VEYA_SHADOWS.card]}>
        <View style={styles.adherenceLeft}>
          <AdherenceRing percentage={adherencePct} size={102} strokeWidth={10} />
        </View>

        <View style={styles.adherenceRight}>
          <Text style={styles.adherenceHeading}>Adherence Today</Text>
          <Text style={styles.adherenceSub}>
            {taken} of {total} doses taken
          </Text>

          <View style={styles.legendList}>
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: '#16A34A' }]} />
              <Text style={styles.legendLabel}>Taken</Text>
              <Text style={styles.legendVal}>{taken}</Text>
            </View>
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
              <Text style={styles.legendLabel}>Pending</Text>
              <Text style={styles.legendVal}>{pending}</Text>
            </View>
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
              <Text style={styles.legendLabel}>Missed</Text>
              <Text style={styles.legendVal}>{missed}</Text>
            </View>
          </View>
        </View>

        {/* Trend Toggle Tab matching Reference Image 2 right edge icon */}
        <Pressable
          onPress={() => setShowTrendChart((p) => !p)}
          accessibilityLabel="Toggle 7-day trend"
          style={styles.trendEdgeTab}
        >
          <Ionicons
            name={showTrendChart ? 'chevron-up' : 'stats-chart'}
            size={18}
            color={VEYA_COLORS.teal}
          />
        </Pressable>
      </View>

      {/* Expandable 7-Day Adherence Bar Chart */}
      {showTrendChart && (
        <View style={[styles.trendCard, VEYA_SHADOWS.card]}>
          <View style={styles.trendHeader}>
            <Text style={styles.trendTitle}>7-Day Adherence Streak</Text>
            <Text style={styles.streakBadge}>🔥 On Track</Text>
          </View>
          <View style={styles.barsRow}>
            {room.weeklyAdherence.map((d) => (
              <View key={d.day} style={styles.barCol}>
                <Text style={styles.barPct}>{d.rate}%</Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: `${Math.max(12, d.rate)}%`,
                        backgroundColor:
                          d.day === 'Today' ? VEYA_COLORS.teal : '#7AB3A4',
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.barDay, d.day === 'Today' && { color: VEYA_COLORS.teal, fontWeight: '900' }]}>
                  {d.day}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* LIVE WELLNESS & VITALS SNAPSHOT ROW */}
      <View style={styles.wellnessStrip}>
        <View style={[styles.miniStatCard, VEYA_SHADOWS.card]}>
          <Text style={styles.miniStatLabel}>Amma's Mood</Text>
          <Text style={styles.miniStatValue}>{moodBadge}</Text>
        </View>
        <View style={[styles.miniStatCard, VEYA_SHADOWS.card]}>
          <Text style={styles.miniStatLabel}>Hydration</Text>
          <Text style={styles.miniStatValue}>
            💧 {room.wellness.hydrationGlasses}/{room.wellness.hydrationTarget}
          </Text>
        </View>
        <Pressable
          onPress={onOpenVitalsModal}
          style={[styles.miniStatCard, VEYA_SHADOWS.card]}
        >
          <Text style={styles.miniStatLabel}>BP • Sugar</Text>
          <Text style={styles.miniStatValue}>
            {room.vitals.bloodPressure.systolic}/{room.vitals.bloodPressure.diastolic}
          </Text>
        </Pressable>
      </View>

      {/* TODAY'S SCHEDULE TIMELINE CARD (Exact match to Reference Image 2!) */}
      <View style={[styles.scheduleCard, VEYA_SHADOWS.card]}>
        <View style={styles.scheduleHeader}>
          <View style={styles.scheduleTitleRow}>
            <Ionicons name="calendar-outline" size={20} color={VEYA_COLORS.teal} />
            <Text style={styles.scheduleTitle}>Today's Schedule</Text>
          </View>
          <Pressable onPress={() => setShowAllControls((p) => !p)}>
            <Text style={styles.viewAllLink}>
              {showAllControls ? 'Compact ↑' : 'View All →'}
            </Text>
          </Pressable>
        </View>

        {showAllControls && (
          <View style={{ marginBottom: 14, gap: 8 }}>
            <View style={styles.searchWrap}>
              <Ionicons name="search" size={16} color={VEYA_COLORS.muted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search medicine..."
                placeholderTextColor={VEYA_COLORS.muted}
                style={styles.searchInput}
              />
            </View>
            <View style={styles.filterRow}>
              {(['All', 'taken', 'pending', 'missed'] as const).map((f) => (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[styles.filterPill, filter === f && styles.filterPillActive]}
                >
                  <Text style={[styles.filterText, filter === f && { color: '#FFFFFF' }]}>
                    {f === 'All' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <View style={styles.timelineList}>
          {filteredMeds.map((med, idx) => {
            const isTaken = med.status === 'taken';
            const isMissed = med.status === 'missed';
            const isLast = idx === filteredMeds.length - 1;
            const isLow =
              typeof med.pillsRemaining === 'number' &&
              med.pillsRemaining <= (med.refillThreshold || 5);

            return (
              <View key={med.id} style={styles.timelineItem}>
                {/* Left Vertical Stepper */}
                <View style={styles.stepperCol}>
                  <Pressable
                    onPress={() => onToggleTaken(med)}
                    style={[
                      styles.stepDot,
                      isTaken
                        ? styles.stepDotTaken
                        : isMissed
                        ? styles.stepDotMissed
                        : styles.stepDotPending,
                    ]}
                  >
                    {isTaken ? (
                      <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                    ) : isMissed ? (
                      <Ionicons name="close" size={14} color="#FFFFFF" />
                    ) : (
                      <Ionicons name="time" size={13} color={VEYA_COLORS.amber} />
                    )}
                  </Pressable>
                  {!isLast && (
                    <View
                      style={[
                        styles.stepLine,
                        { backgroundColor: isTaken ? '#A8C9BE' : '#E2E8F0' },
                      ]}
                    />
                  )}
                </View>

                {/* Right Medicine Content */}
                <View style={[styles.stepContent, !isLast && { paddingBottom: 16 }]}>
                  <View style={styles.stepTopRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.stepMedTitle}>
                        {med.category} – {med.name}
                      </Text>
                      {isTaken ? (
                        <Text style={styles.stepStatusTaken}>
                          Taken at {med.takenAt || med.time}
                        </Text>
                      ) : isMissed ? (
                        <Text style={styles.stepStatusMissed}>
                          Missed • Scheduled {med.time}
                        </Text>
                      ) : (
                        <Text style={styles.stepStatusPending}>
                          Pending • {med.time}
                          {med.snoozedUntil ? ` (Snoozed → ${med.snoozedUntil})` : ''}
                        </Text>
                      )}
                    </View>

                    <PillVisual
                      shape={med.pillShape}
                      primaryColor={med.pillColor}
                      accentColor={med.pillAccentColor}
                      size={32}
                    />
                  </View>

                  {(isLow || med.refillRequested) && (
                    <View style={styles.lowStockRow}>
                      <Text style={styles.lowStockText}>
                        ⚠️ {med.pillsRemaining} pills left
                        {med.refillRequested ? ' (Amma asked for refill)' : ''}
                      </Text>
                      <Pressable
                        onPress={() => onRestockMedicine(med)}
                        style={styles.restockBtn}
                      >
                        <Text style={styles.restockBtnText}>Restock +30</Text>
                      </Pressable>
                    </View>
                  )}

                  {/* Quick Caregiver Action Row */}
                  <View style={styles.stepActionsRow}>
                    <Pressable
                      onPress={() => onToggleTaken(med)}
                      style={[
                        styles.actionChip,
                        isTaken ? styles.actionChipSoft : styles.actionChipPrimary,
                      ]}
                    >
                      <Text
                        style={[
                          styles.actionChipText,
                          { color: isTaken ? VEYA_COLORS.teal : '#FFFFFF' },
                        ]}
                      >
                        {isTaken ? 'Mark Pending' : 'Confirm Taken'}
                      </Text>
                    </Pressable>

                    {!isTaken && (
                      <Pressable
                        onPress={() => onNudgeAmma(med)}
                        style={styles.actionChipOutline}
                      >
                        <Ionicons name="notifications-outline" size={13} color={VEYA_COLORS.teal} />
                        <Text style={styles.actionChipOutlineText}>Nudge</Text>
                      </Pressable>
                    )}

                    {showAllControls && !isTaken && !isMissed && (
                      <Pressable
                        onPress={() => onMarkMissed(med)}
                        style={styles.actionChipDanger}
                      >
                        <Text style={styles.actionChipDangerText}>Missed</Text>
                      </Pressable>
                    )}

                    {showAllControls && (
                      <Pressable
                        onPress={() => onDeleteMedicine(med)}
                        style={styles.trashBtn}
                      >
                        <Ionicons name="trash-outline" size={15} color={VEYA_COLORS.rose} />
                      </Pressable>
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* EMERGENCY STATUS CARD matching Reference Image 2 Bottom Card */}
      <Pressable
        onPress={onOpenAlertsTab}
        style={[
          styles.emergencyStatusCard,
          room.emergency.active && styles.emergencyStatusActive,
          VEYA_SHADOWS.card,
        ]}
      >
        <View style={styles.emergencyStatusLeft}>
          <View
            style={[
              styles.emergencyBellWrap,
              room.emergency.active && { backgroundColor: '#FFFFFF' },
            ]}
          >
            <Ionicons
              name="notifications"
              size={20}
              color={VEYA_COLORS.rose}
            />
          </View>
          <View>
            <Text
              style={[
                styles.emergencyStatusTitle,
                room.emergency.active && { color: '#FFFFFF' },
              ]}
            >
              {room.emergency.active ? 'Emergency Alert Active!' : 'No Emergency Alerts'}
            </Text>
            <Text
              style={[
                styles.emergencyStatusSub,
                room.emergency.active && { color: '#FEE2E2' },
              ]}
            >
              {room.emergency.active
                ? `${room.emergency.reason} • Tap to review`
                : 'All is well! 😊'}
            </Text>
          </View>
        </View>
        <Ionicons
          name="chevron-forward"
          size={20}
          color={room.emergency.active ? '#FFFFFF' : VEYA_COLORS.rose}
        />
      </Pressable>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 96,
  },
  titleBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 25,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13.5,
    color: VEYA_COLORS.muted,
    marginTop: 2,
    fontWeight: '500',
  },
  addBtn: {
    backgroundColor: VEYA_COLORS.teal,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13.5,
  },
  adherenceCard: {
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    position: 'relative',
  },
  adherenceLeft: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  adherenceRight: {
    flex: 1,
  },
  adherenceHeading: {
    fontSize: 16.5,
    fontWeight: '900',
    color: VEYA_COLORS.tealDark,
  },
  adherenceSub: {
    fontSize: 13,
    color: VEYA_COLORS.muted,
    fontWeight: '600',
    marginTop: 2,
    marginBottom: 10,
  },
  legendList: {
    gap: 5,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  legendLabel: {
    fontSize: 13,
    color: VEYA_COLORS.ink,
    fontWeight: '600',
    width: 68,
  },
  legendVal: {
    fontSize: 13.5,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  trendEdgeTab: {
    position: 'absolute',
    right: 0,
    top: '36%',
    backgroundColor: VEYA_COLORS.tealSoft,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderRightWidth: 0,
    borderColor: VEYA_COLORS.tealSoftBorder,
  },
  trendCard: {
    marginTop: 12,
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  trendTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  streakBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
    backgroundColor: VEYA_COLORS.tealSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 112,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  barPct: {
    fontSize: 10,
    fontWeight: '700',
    color: VEYA_COLORS.muted,
  },
  barTrack: {
    width: 18,
    height: 68,
    backgroundColor: '#EDF3F1',
    borderRadius: 9,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 9,
  },
  barDay: {
    fontSize: 11,
    fontWeight: '700',
    color: VEYA_COLORS.muted,
  },
  wellnessStrip: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  miniStatCard: {
    flex: 1,
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  miniStatLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: VEYA_COLORS.muted,
  },
  miniStatValue: {
    fontSize: 14,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
    marginTop: 3,
  },
  scheduleCard: {
    marginTop: 14,
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  scheduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  scheduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scheduleTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  viewAllLink: {
    fontSize: 13,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: VEYA_COLORS.ink,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  filterPillActive: {
    backgroundColor: VEYA_COLORS.teal,
    borderColor: VEYA_COLORS.teal,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: VEYA_COLORS.ink,
  },
  timelineList: {
    marginTop: 2,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 12,
  },
  stepperCol: {
    alignItems: 'center',
    width: 24,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotTaken: {
    backgroundColor: VEYA_COLORS.teal,
  },
  stepDotPending: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: VEYA_COLORS.amber,
  },
  stepDotMissed: {
    backgroundColor: VEYA_COLORS.rose,
  },
  stepLine: {
    width: 2,
    flex: 1,
    marginVertical: 3,
  },
  stepContent: {
    flex: 1,
  },
  stepTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepMedTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  stepStatusTaken: {
    fontSize: 12.5,
    fontWeight: '600',
    color: VEYA_COLORS.muted,
    marginTop: 2,
  },
  stepStatusPending: {
    fontSize: 12.5,
    fontWeight: '700',
    color: VEYA_COLORS.amber,
    marginTop: 2,
  },
  stepStatusMissed: {
    fontSize: 12.5,
    fontWeight: '700',
    color: VEYA_COLORS.rose,
    marginTop: 2,
  },
  lowStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    backgroundColor: VEYA_COLORS.amberBg,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  lowStockText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#92400E',
  },
  restockBtn: {
    backgroundColor: VEYA_COLORS.white,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  restockBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
  },
  stepActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  actionChip: {
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 10,
  },
  actionChipPrimary: {
    backgroundColor: VEYA_COLORS.teal,
  },
  actionChipSoft: {
    backgroundColor: VEYA_COLORS.tealSoft,
  },
  actionChipText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  actionChipOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    backgroundColor: VEYA_COLORS.creamSoft,
  },
  actionChipOutlineText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
  },
  actionChipDanger: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: VEYA_COLORS.roseBg,
  },
  actionChipDangerText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: VEYA_COLORS.rose,
  },
  trashBtn: {
    padding: 5,
    borderRadius: 8,
    backgroundColor: VEYA_COLORS.roseBg,
  },
  emergencyStatusCard: {
    marginTop: 14,
    backgroundColor: VEYA_COLORS.roseBg,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: VEYA_COLORS.roseBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emergencyStatusActive: {
    backgroundColor: VEYA_COLORS.rose,
    borderColor: '#FCA5A5',
  },
  emergencyStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emergencyBellWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(220, 38, 38, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyStatusTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: VEYA_COLORS.rose,
  },
  emergencyStatusSub: {
    fontSize: 12.5,
    color: VEYA_COLORS.muted,
    marginTop: 1,
  },
});
