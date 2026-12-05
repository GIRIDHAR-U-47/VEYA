import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  StyleSheet,
  Linking,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FamilyRoomState, MedicineItem } from '@shared/types';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';
import { AmmaAvatar } from '@shared/components/VeyaIllustrations';

interface CaregiverHomeScreenProps {
  room: FamilyRoomState;
  onRingVoiceCheckIn: () => Promise<void>;
  onSendNudge: (message: string) => Promise<void>;
  onRestockMedicine: (med: MedicineItem) => Promise<void>;
  onAddCareNote: (text: string) => Promise<void>;
  onOpenVitalsModal: () => void;
  onFetchSummary: () => Promise<string>;
}

const NUDGE_PRESETS = [
  'Amma, please remember to take your Metformin 500mg after dinner with water.',
  'Amma, please drink a warm glass of water right now 💧',
  'I will call you at 8:30 PM tonight, Amma ❤️',
];

export const CaregiverHomeScreen: React.FC<CaregiverHomeScreenProps> = ({
  room,
  onRingVoiceCheckIn,
  onSendNudge,
  onRestockMedicine,
  onAddCareNote,
  onOpenVitalsModal,
  onFetchSummary,
}) => {
  const [showNudgeModal, setShowNudgeModal] = useState(false);
  const [nudgeText, setNudgeText] = useState('');
  const [noteText, setNoteText] = useState('');
  const [summaryText, setSummaryText] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const lowStockMeds = room.medicines.filter(
    (m) =>
      m.refillRequested ||
      (typeof m.pillsRemaining === 'number' && m.pillsRemaining <= (m.refillThreshold || 5))
  );

  const handleOpenSummary = async () => {
    const text = await onFetchSummary();
    setSummaryText(text);
    setCopiedNotice(false);
  };

  const handleCopySummary = async () => {
    if (!summaryText) return;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(summaryText).catch(() => {});
    }
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2500);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Parent Profile Live Card */}
      <View style={[styles.parentCard, VEYA_SHADOWS.card]}>
        <View style={styles.parentTop}>
          <AmmaAvatar size={56} />
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.parentName}>{room.parentProfile.name}</Text>
              <View
                style={[
                  styles.presenceChip,
                  {
                    backgroundColor: room.presence.parentOnline
                      ? VEYA_COLORS.successBg
                      : VEYA_COLORS.cream,
                  },
                ]}
              >
                <View
                  style={[
                    styles.presenceDot,
                    {
                      backgroundColor: room.presence.parentOnline
                        ? '#16A34A'
                        : VEYA_COLORS.muted,
                    },
                  ]}
                />
                <Text style={styles.presenceText}>
                  {room.presence.parentOnline ? 'Live' : 'Standby'}
                </Text>
              </View>
            </View>
            <Text style={styles.parentMeta}>
              {room.parentProfile.age} yrs • {room.parentProfile.location} • Speaks{' '}
              {room.parentProfile.preferredLanguage.toUpperCase()}
            </Text>
            <View style={styles.conditionsRow}>
              {room.parentProfile.conditions.map((c) => (
                <View key={c} style={styles.conditionTag}>
                  <Text style={styles.conditionTagText}>{c}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.vitalsSummaryBar}>
          <View style={styles.vitalCell}>
            <Text style={styles.vitalLabel}>BP</Text>
            <Text style={styles.vitalValue}>
              {room.vitals.bloodPressure.systolic}/{room.vitals.bloodPressure.diastolic}
            </Text>
            <Text style={styles.vitalStatus}>{room.vitals.bloodPressure.status}</Text>
          </View>
          <View style={styles.vitalDivider} />
          <View style={styles.vitalCell}>
            <Text style={styles.vitalLabel}>Sugar</Text>
            <Text style={styles.vitalValue}>{room.vitals.bloodSugar.value} mg/dL</Text>
            <Text style={styles.vitalStatus}>{room.vitals.bloodSugar.status}</Text>
          </View>
          <View style={styles.vitalDivider} />
          <View style={styles.vitalCell}>
            <Text style={styles.vitalLabel}>Water</Text>
            <Text style={styles.vitalValue}>
              {room.wellness.hydrationGlasses}/{room.wellness.hydrationTarget}
            </Text>
            <Text style={styles.vitalStatus}>Glasses</Text>
          </View>
        </View>
      </View>

      {/* Real-Time Caregiver Remote Actions */}
      <Text style={styles.sectionHeader}>LIVE REMOTE ACTIONS</Text>
      <View style={styles.actionsGrid}>
        <Pressable
          onPress={onRingVoiceCheckIn}
          style={({ pressed }) => [styles.actionTile, VEYA_SHADOWS.card, pressed && { opacity: 0.9 }]}
        >
          <View style={[styles.actionTileIcon, { backgroundColor: VEYA_COLORS.teal }]}>
            <Ionicons name="volume-high" size={22} color="#FFFFFF" />
          </View>
          <Text style={styles.actionTileTitle}>Ring Voice Check-In</Text>
          <Text style={styles.actionTileSub}>Speaks aloud on Amma's phone</Text>
        </Pressable>

        <Pressable
          onPress={() => setShowNudgeModal(true)}
          style={({ pressed }) => [styles.actionTile, VEYA_SHADOWS.card, pressed && { opacity: 0.9 }]}
        >
          <View style={[styles.actionTileIcon, { backgroundColor: '#0284C7' }]}>
            <Ionicons name="chatbubble-ellipses" size={22} color="#FFFFFF" />
          </View>
          <Text style={styles.actionTileTitle}>Send Gentle Nudge</Text>
          <Text style={styles.actionTileSub}>Banner + voice reminder</Text>
        </Pressable>

        <Pressable
          onPress={onOpenVitalsModal}
          style={({ pressed }) => [styles.actionTile, VEYA_SHADOWS.card, pressed && { opacity: 0.9 }]}
        >
          <View style={[styles.actionTileIcon, { backgroundColor: VEYA_COLORS.amber }]}>
            <Ionicons name="pulse" size={22} color="#FFFFFF" />
          </View>
          <Text style={styles.actionTileTitle}>Log Vitals</Text>
          <Text style={styles.actionTileSub}>Update BP, Sugar & HR</Text>
        </Pressable>

        <Pressable
          onPress={handleOpenSummary}
          style={({ pressed }) => [styles.actionTile, VEYA_SHADOWS.card, pressed && { opacity: 0.9 }]}
        >
          <View style={[styles.actionTileIcon, { backgroundColor: '#16A34A' }]}>
            <Ionicons name="logo-whatsapp" size={22} color="#FFFFFF" />
          </View>
          <Text style={styles.actionTileTitle}>Daily Summary</Text>
          <Text style={styles.actionTileSub}>Share WhatsApp report</Text>
        </Pressable>
      </View>

      {/* Refill Watchlist (Medisafe-inspired) */}
      <View style={[styles.sectionCard, VEYA_SHADOWS.card]}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>💊 Refill Watchlist</Text>
          <Text style={styles.cardBadge}>{lowStockMeds.length} low</Text>
        </View>
        {lowStockMeds.length === 0 ? (
          <Text style={styles.emptyText}>All medicines have healthy stock remaining.</Text>
        ) : (
          <View style={{ gap: 8, marginTop: 10 }}>
            {lowStockMeds.map((med) => (
              <View key={med.id} style={styles.refillRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.refillMedName}>{med.name}</Text>
                  <Text style={styles.refillMedSub}>
                    {med.pillsRemaining} pills left
                    {med.refillRequested ? ' • Parent requested refill!' : ''}
                  </Text>
                </View>
                <Pressable
                  onPress={() => onRestockMedicine(med)}
                  style={styles.restockBtn}
                >
                  <Text style={styles.restockBtnText}>Restock +30</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Shared Family Care Notes (CaringVillage-inspired) */}
      <View style={[styles.sectionCard, VEYA_SHADOWS.card]}>
        <Text style={styles.cardTitle}>📝 Shared Family Care Notes</Text>
        <View style={styles.noteInputRow}>
          <TextInput
            value={noteText}
            onChangeText={setNoteText}
            placeholder="Write a note for Amma & family..."
            placeholderTextColor={VEYA_COLORS.muted}
            style={styles.noteInput}
          />
          <Pressable
            onPress={async () => {
              if (!noteText.trim()) return;
              const val = noteText.trim();
              setNoteText('');
              await onAddCareNote(val);
            }}
            style={styles.noteAddBtn}
          >
            <Text style={styles.noteAddBtnText}>Post</Text>
          </Pressable>
        </View>

        <View style={{ gap: 8, marginTop: 10 }}>
          {room.careNotes.slice(0, 4).map((note) => (
            <View key={note.id} style={styles.noteItem}>
              <View style={styles.noteMeta}>
                <Text style={styles.noteAuthor}>{note.author}</Text>
                <Text style={styles.noteTime}>{note.timestamp}</Text>
              </View>
              <Text style={styles.noteBody}>{note.text}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Quick Call Doctor Card */}
      <Pressable
        onPress={() => Linking.openURL(`tel:${room.doctor.phone.replace(/\s+/g, '')}`).catch(() => {})}
        style={[styles.doctorCard, VEYA_SHADOWS.card]}
      >
        <View style={styles.doctorIcon}>
          <Ionicons name="medkit" size={22} color={VEYA_COLORS.teal} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.doctorName}>{room.doctor.name}</Text>
          <Text style={styles.doctorClinic}>{room.doctor.clinic}</Text>
        </View>
        <View style={styles.callDoctorBtn}>
          <Ionicons name="call" size={16} color="#FFFFFF" />
          <Text style={styles.callDoctorText}>Call</Text>
        </View>
      </Pressable>

      {/* SEND NUDGE MODAL */}
      <Modal
        visible={showNudgeModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNudgeModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Send Gentle Nudge to Amma</Text>
              <Pressable onPress={() => setShowNudgeModal(false)}>
                <Ionicons name="close-circle" size={26} color={VEYA_COLORS.muted} />
              </Pressable>
            </View>
            <Text style={styles.modalSub}>
              Appears immediately on Amma's screen and VEYA speaks it gently.
            </Text>

            <View style={{ gap: 8, marginTop: 12, width: '100%' }}>
              {NUDGE_PRESETS.map((preset) => (
                <Pressable
                  key={preset}
                  onPress={async () => {
                    setShowNudgeModal(false);
                    await onSendNudge(preset);
                  }}
                  style={styles.presetNudge}
                >
                  <Text style={styles.presetNudgeText}>“{preset}”</Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              value={nudgeText}
              onChangeText={setNudgeText}
              placeholder="Or type a custom message..."
              placeholderTextColor={VEYA_COLORS.muted}
              style={[styles.noteInput, { width: '100%', marginTop: 14 }]}
            />
            <Pressable
              onPress={async () => {
                if (!nudgeText.trim()) return;
                const val = nudgeText.trim();
                setNudgeText('');
                setShowNudgeModal(false);
                await onSendNudge(val);
              }}
              style={styles.modalPrimaryBtn}
            >
              <Text style={styles.modalPrimaryBtnText}>Send Nudge Now</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* WHATSAPP SUMMARY MODAL */}
      <Modal
        visible={Boolean(summaryText)}
        transparent
        animationType="fade"
        onRequestClose={() => setSummaryText(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Daily Care Summary</Text>
              <Pressable onPress={() => setSummaryText(null)}>
                <Ionicons name="close-circle" size={26} color={VEYA_COLORS.muted} />
              </Pressable>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryText}>{summaryText}</Text>
            </View>
            <Pressable onPress={handleCopySummary} style={styles.modalPrimaryBtn}>
              <Text style={styles.modalPrimaryBtnText}>
                {copiedNotice ? 'Copied to Clipboard ✓' : 'Copy Summary for WhatsApp'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 96,
  },
  parentCard: {
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  parentTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  parentName: {
    fontSize: 19,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  presenceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  presenceDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  presenceText: {
    fontSize: 11,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  parentMeta: {
    fontSize: 12.5,
    color: VEYA_COLORS.muted,
    marginTop: 2,
    fontWeight: '600',
  },
  conditionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  conditionTag: {
    backgroundColor: VEYA_COLORS.tealSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  conditionTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
  },
  vitalsSummaryBar: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: VEYA_COLORS.borderSoft,
    flexDirection: 'row',
    alignItems: 'center',
  },
  vitalCell: {
    flex: 1,
    alignItems: 'center',
  },
  vitalDivider: {
    width: 1,
    height: 32,
    backgroundColor: VEYA_COLORS.borderSoft,
  },
  vitalLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: VEYA_COLORS.muted,
  },
  vitalValue: {
    fontSize: 15,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
    marginTop: 2,
  },
  vitalStatus: {
    fontSize: 10.5,
    fontWeight: '700',
    color: VEYA_COLORS.success,
  },
  sectionHeader: {
    marginTop: 16,
    marginBottom: 8,
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: VEYA_COLORS.muted,
    marginLeft: 4,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionTile: {
    width: '48.5%',
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  actionTileIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionTileTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  actionTileSub: {
    fontSize: 11.5,
    color: VEYA_COLORS.muted,
    marginTop: 2,
  },
  sectionCard: {
    marginTop: 14,
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  cardBadge: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#92400E',
    backgroundColor: VEYA_COLORS.amberBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  emptyText: {
    fontSize: 13,
    color: VEYA_COLORS.muted,
    marginTop: 8,
  },
  refillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: VEYA_COLORS.amberBg,
    borderRadius: 14,
    padding: 12,
  },
  refillMedName: {
    fontSize: 14,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  refillMedSub: {
    fontSize: 12,
    color: '#92400E',
    fontWeight: '700',
    marginTop: 1,
  },
  restockBtn: {
    backgroundColor: VEYA_COLORS.teal,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  restockBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  noteInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  noteInput: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: VEYA_COLORS.ink,
  },
  noteAddBtn: {
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 14,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  noteAddBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13.5,
  },
  noteItem: {
    backgroundColor: VEYA_COLORS.creamSoft,
    borderRadius: 14,
    padding: 11,
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
  },
  noteMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  noteAuthor: {
    fontSize: 12,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
  },
  noteTime: {
    fontSize: 11,
    color: VEYA_COLORS.muted,
  },
  noteBody: {
    fontSize: 13,
    color: VEYA_COLORS.ink,
    lineHeight: 18,
  },
  doctorCard: {
    marginTop: 14,
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  doctorIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: VEYA_COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doctorName: {
    fontSize: 15,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  doctorClinic: {
    fontSize: 12.5,
    color: VEYA_COLORS.muted,
    marginTop: 1,
  },
  callDoctorBtn: {
    backgroundColor: VEYA_COLORS.teal,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  callDoctorText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 42, 57, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 26,
    padding: 20,
    alignItems: 'center',
  },
  modalHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  modalSub: {
    fontSize: 13,
    color: VEYA_COLORS.muted,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  presetNudge: {
    backgroundColor: VEYA_COLORS.tealSoft,
    borderWidth: 1,
    borderColor: VEYA_COLORS.tealSoftBorder,
    borderRadius: 14,
    padding: 12,
  },
  presetNudgeText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: VEYA_COLORS.tealDark,
  },
  modalPrimaryBtn: {
    marginTop: 14,
    width: '100%',
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 15,
    paddingVertical: 13,
    alignItems: 'center',
  },
  modalPrimaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 14.5,
  },
  summaryBox: {
    marginTop: 12,
    width: '100%',
    backgroundColor: VEYA_COLORS.cream,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  summaryText: {
    fontSize: 12.5,
    color: VEYA_COLORS.ink,
    lineHeight: 19,
  },
});
