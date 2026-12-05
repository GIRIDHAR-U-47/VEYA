import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  StyleSheet,
  Modal,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { FamilyRoomState, LanguageCode, MedicineItem, MoodLevel } from '@shared/types';
import { PARENT_I18N } from '@shared/i18n';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';
import { PillVisual } from '@shared/components/PillVisual';
import { AmmaAvatar, CountrysideBackdrop } from '@shared/components/VeyaIllustrations';
import { VoiceOrb } from './VoiceOrb';
import { QuickReplyRow } from './QuickReplyRow';

interface ParentHomeScreenProps {
  room: FamilyRoomState;
  language: LanguageCode;
  isListening: boolean;
  isSpeaking: boolean;
  transcript: string;
  veyaReply: string;
  autoplayBlocked: boolean;
  micNotice: string | null;
  largeText: boolean;
  onToggleLargeText: () => void;
  onMicPress: () => void;
  onVoiceQuery: (query: string) => Promise<void>;
  onReplaySpeech: (text?: string) => void;
  onMarkTaken: (medicine?: MedicineItem) => Promise<void>;
  onSnooze15: (medicine?: MedicineItem) => Promise<void>;
  onRequestRefill: (medicine: MedicineItem) => Promise<void>;
  onDismissNudge: () => Promise<void>;
  onResolveEmergency: () => Promise<void>;
  onOpenSos: () => void;
  onLogMood: (mood: MoodLevel) => Promise<void>;
  onLogHydration: () => Promise<void>;
  onTriggerCheckIn: () => void;
}

export const ParentHomeScreen: React.FC<ParentHomeScreenProps> = ({
  room,
  language,
  isListening,
  isSpeaking,
  transcript,
  veyaReply,
  autoplayBlocked,
  micNotice,
  largeText,
  onToggleLargeText,
  onMicPress,
  onVoiceQuery,
  onReplaySpeech,
  onMarkTaken,
  onSnooze15,
  onRequestRefill,
  onDismissNudge,
  onResolveEmergency,
  onOpenSos,
  onLogMood,
  onLogHydration,
  onTriggerCheckIn,
}) => {
  const [showTypeBox, setShowTypeBox] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [doubleDoseGuardMed, setDoubleDoseGuardMed] = useState<MedicineItem | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  const ui = PARENT_I18N[language];
  const nextMed = room.medicines.find((m) => m.status === 'pending');
  const takenCount = room.medicines.filter((m) => m.status === 'taken').length;
  const totalCount = room.medicines.length;
  const progressPct = totalCount > 0 ? Math.round((takenCount / totalCount) * 100) : 100;

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handleSendTyped = async () => {
    if (!typedText.trim()) return;
    const text = typedText.trim();
    setTypedText('');
    await onVoiceQuery(text);
  };

  const handleQuickTakeNext = async () => {
    triggerHaptic();
    if (!nextMed) {
      await onVoiceQuery(ui.quickYesQuery);
      return;
    }
    await onMarkTaken(nextMed);
  };

  const handleTapScheduleMedicine = async (med: MedicineItem) => {
    triggerHaptic();
    if (med.status === 'taken') {
      setDoubleDoseGuardMed(med);
      return;
    }
    await onMarkTaken(med);
  };

  const statusText = isListening
    ? ui.listening
    : isSpeaking
    ? ui.speaking
    : ui.tapToTalk;

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Autoplay notice on browser reload */}
      {autoplayBlocked && (
        <Pressable
          onPress={() => onReplaySpeech(veyaReply)}
          style={styles.autoplayBanner}
        >
          <Ionicons name="volume-high" size={18} color="#FFFFFF" />
          <Text style={styles.autoplayBannerText}>Tap to hear VEYA speak</Text>
        </Pressable>
      )}

      {/* Active Emergency Banner */}
      {room.emergency.active && (
        <View style={[styles.emergencyBanner, VEYA_SHADOWS.card]}>
          <View style={styles.emergencyBannerRow}>
            <View style={styles.emergencyIconWrap}>
              <Ionicons name="warning" size={24} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.emergencyBannerTitle}>Emergency Alert Active!</Text>
              <Text style={styles.emergencyBannerSub}>
                {room.caregiverProfile.name} notified at {room.emergency.timestamp || 'just now'}.
              </Text>
            </View>
          </View>
          <Pressable onPress={onResolveEmergency} style={styles.emergencySafeBtn}>
            <Text style={styles.emergencySafeBtnText}>I am Safe Now</Text>
          </Pressable>
        </View>
      )}

      {/* Active Caregiver Nudge Banner */}
      {room.activeNudge && (
        <View style={[styles.nudgeBanner, VEYA_SHADOWS.card]}>
          <View style={styles.nudgeTopRow}>
            <View style={styles.nudgeIconCircle}>
              <Ionicons name="heart" size={18} color={VEYA_COLORS.tealSoft} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.nudgeSender}>
                Reminder from {room.activeNudge.senderName} • {room.activeNudge.timestamp}
              </Text>
              <Text style={[styles.nudgeMessage, largeText && { fontSize: 18 }]}>
                “{room.activeNudge.message}”
              </Text>
            </View>
          </View>
          <View style={styles.nudgeActions}>
            <Pressable
              onPress={() => onReplaySpeech(room.activeNudge?.message)}
              style={styles.nudgeHearBtn}
            >
              <Ionicons name="volume-high" size={15} color="#FFFFFF" />
              <Text style={styles.nudgeHearText}>Hear</Text>
            </Pressable>
            <Pressable onPress={onDismissNudge} style={styles.nudgeGotItBtn}>
              <Text style={styles.nudgeGotItText}>Got It</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Greeting Row with Amma Avatar + "Hello, Amma!" Pill + Aa Button (Ref Images 1 & 2) */}
      <View style={styles.greetingRow}>
        <View style={{ width: 42 }} />
        <View style={[styles.greetingPill, VEYA_SHADOWS.card]}>
          <AmmaAvatar size={38} />
          <Text style={[styles.greetingText, largeText && { fontSize: 17 }]}>
            {ui.greetingPill} 🙏
          </Text>
        </View>
        <Pressable
          onPress={onToggleLargeText}
          accessibilityLabel="Toggle Large Text"
          style={[
            styles.aaButton,
            largeText && styles.aaButtonActive,
            VEYA_SHADOWS.card,
          ]}
        >
          <Text style={[styles.aaText, largeText && { color: '#FFFFFF' }]}>Aa</Text>
        </Pressable>
      </View>

      {/* Main Headline matching Reference Images 1 & 2 */}
      <View style={styles.headlineWrap}>
        {nextMed ? (
          <Text style={[styles.headline, largeText && styles.headlineLarge]}>
            {ui.headlinePendingPrefix}{' '}
            {'\n'}
            <Text style={styles.headlineHighlight}>
              {language === 'en' ? `your ${nextMed.name}.` : nextMed.name}
            </Text>
          </Text>
        ) : (
          <Text style={[styles.headline, largeText && styles.headlineLarge]}>
            <Text style={styles.headlineHighlight}>{ui.headlineDone}</Text>
          </Text>
        )}
      </View>

      {/* Concentric Microphone Orb + Flanking Equalizer Bars */}
      <VoiceOrb
        isListening={isListening}
        isSpeaking={isSpeaking}
        statusLabel={statusText}
        onPress={onMicPress}
        largeText={largeText}
      />

      {/* 3 Signature Quick-Reply Pills matching Reference Images 1 & 2 */}
      <QuickReplyRow
        ui={ui}
        onYesTookIt={handleQuickTakeNext}
        onNotYet={() => {
          triggerHaptic();
          onVoiceQuery(ui.quickNotYetQuery);
        }}
        onWhatIsNext={() => {
          triggerHaptic();
          onVoiceQuery(ui.quickNextQuery);
        }}
        largeText={largeText}
      />

      {/* VEYA Voice Companion Speech Bubble Card */}
      <View style={[styles.replyCard, VEYA_SHADOWS.card]}>
        <View style={styles.replyCardHeader}>
          <Text style={styles.replyCardTag}>
            {transcript ? 'YOU SAID' : 'VEYA COMPANION'}
          </Text>
          <View style={styles.replyHeaderActions}>
            <Pressable onPress={onTriggerCheckIn} style={styles.miniActionPill}>
              <Ionicons name="sparkles" size={13} color={VEYA_COLORS.teal} />
              <Text style={styles.miniActionText}>{ui.checkInPromptBtn}</Text>
            </Pressable>
            <Pressable
              onPress={() => onReplaySpeech(veyaReply)}
              style={styles.listenPill}
            >
              <Ionicons
                name={isSpeaking ? 'stop-circle' : 'volume-high'}
                size={14}
                color={isSpeaking ? VEYA_COLORS.rose : VEYA_COLORS.teal}
              />
              <Text
                style={[
                  styles.listenPillText,
                  isSpeaking && { color: VEYA_COLORS.rose },
                ]}
              >
                {isSpeaking ? 'Stop' : 'Listen'}
              </Text>
            </Pressable>
          </View>
        </View>

        {Boolean(transcript) && (
          <Text style={[styles.transcriptText, largeText && { fontSize: 20 }]}>
            “{transcript}”
          </Text>
        )}
        <Text style={[styles.veyaReplyText, largeText && { fontSize: 18, lineHeight: 26 }]}>
          {veyaReply}
        </Text>

        {/* Type instead toggle + disclaimer row */}
        <View style={styles.replyFooterRow}>
          <Pressable
            onPress={() => setShowTypeBox((prev) => !prev)}
            style={styles.typeInsteadBtn}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={15} color={VEYA_COLORS.ink} />
            <Text style={styles.typeInsteadText}>
              {showTypeBox ? ui.hideKeyboard : ui.typeInstead}
            </Text>
          </Pressable>
          <Text style={styles.disclaimerText}>{ui.disclaimer}</Text>
        </View>

        {(showTypeBox || Boolean(micNotice)) && (
          <View style={styles.typeDrawer}>
            {Boolean(micNotice) && (
              <View style={styles.micNoticeBox}>
                <Ionicons name="information-circle" size={16} color={VEYA_COLORS.amber} />
                <Text style={styles.micNoticeText}>{micNotice}</Text>
              </View>
            )}
            <View style={styles.inputRow}>
              <TextInput
                value={typedText}
                onChangeText={setTypedText}
                placeholder={ui.typePlaceholder}
                placeholderTextColor={VEYA_COLORS.muted}
                onSubmitEditing={handleSendTyped}
                style={styles.textInput}
              />
              <Pressable onPress={handleSendTyped} style={styles.sendBtn}>
                <Ionicons name="send" size={16} color="#FFFFFF" />
                <Text style={styles.sendBtnText}>{ui.send}</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      {/* NEXT MEDICINE CARD (Soft Mint Card + Capsule Visual matching Reference Image 1!) */}
      <Pressable
        onPress={() => setShowScheduleModal(true)}
        style={[styles.nextMedCard, VEYA_SHADOWS.card]}
      >
        <View style={styles.nextMedTopRow}>
          <View style={styles.nextMedBadgeRow}>
            <Ionicons name="calendar-outline" size={17} color={VEYA_COLORS.teal} />
            <Text style={styles.nextMedTitle}>{ui.nextMedicineTitle}</Text>
          </View>
          <View style={styles.progressBadge}>
            <Text style={styles.progressBadgeText}>
              {takenCount}/{totalCount} taken • {progressPct}%
            </Text>
          </View>
        </View>

        {nextMed ? (
          <>
            <View style={styles.nextMedBody}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.nextMedName, largeText && { fontSize: 23 }]}>
                  {nextMed.name}
                </Text>
                <Text style={[styles.nextMedTime, largeText && { fontSize: 16 }]}>
                  {nextMed.category} • {nextMed.time}
                  {nextMed.snoozedUntil ? ` (Snoozed to ${nextMed.snoozedUntil})` : ''}
                </Text>
                <View style={styles.nextMedMetaRow}>
                  <View style={styles.dosageChip}>
                    <Text style={styles.dosageChipText}>{nextMed.dosage}</Text>
                  </View>
                  <Text style={styles.foodNote} numberOfLines={1}>
                    {nextMed.instructions}
                  </Text>
                </View>
                {typeof nextMed.pillsRemaining === 'number' &&
                  nextMed.pillsRemaining <= (nextMed.refillThreshold || 5) && (
                    <View style={styles.lowRefillPill}>
                      <Ionicons name="alert-circle" size={14} color={VEYA_COLORS.amber} />
                      <Text style={styles.lowRefillText}>
                        Only {nextMed.pillsRemaining} left
                      </Text>
                    </View>
                  )}
              </View>

              <PillVisual
                shape={nextMed.pillShape}
                primaryColor={nextMed.pillColor}
                accentColor={nextMed.pillAccentColor}
                size={66}
              />
            </View>

            <View style={styles.nextMedActionRow}>
              <Pressable
                onPress={handleQuickTakeNext}
                style={({ pressed }) => [
                  styles.primaryTakeBtn,
                  pressed && { opacity: 0.9 },
                ]}
              >
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                <Text style={styles.primaryTakeBtnText}>{ui.markTakenBtn}</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerHaptic();
                  onSnooze15(nextMed);
                }}
                style={styles.snoozeBtn}
              >
                <Ionicons name="alarm-outline" size={17} color={VEYA_COLORS.teal} />
                <Text style={styles.snoozeBtnText}>{ui.snooze15Btn}</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.allDoneInner}>
            <Ionicons name="checkmark-done-circle" size={40} color={VEYA_COLORS.success} />
            <View style={{ flex: 1 }}>
              <Text style={styles.allDoneTitle}>All Medicines Taken Today!</Text>
              <Text style={styles.allDoneSub}>
                Great job, {room.parentProfile.honorific}. {room.caregiverProfile.name} can see your 100% score!
              </Text>
            </View>
          </View>
        )}
      </Pressable>

      {/* NEED HELP? EMERGENCY CARD (Soft Blush Card matching Reference Image 1!) */}
      <Pressable
        onPress={() => {
          triggerHaptic();
          onOpenSos();
        }}
        style={({ pressed }) => [
          styles.sosCard,
          VEYA_SHADOWS.card,
          pressed && { opacity: 0.92 },
        ]}
      >
        <View style={styles.sosLeft}>
          <View style={styles.sosCircle}>
            <Ionicons name="call" size={20} color="#FFFFFF" />
            <Text style={styles.sosMiniTag}>SOS</Text>
          </View>
          <View>
            <Text style={[styles.sosCardTitle, largeText && { fontSize: 19 }]}>
              {ui.needHelpTitle}
            </Text>
            <Text style={styles.sosCardSub}>{ui.needHelpSub}</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={22} color={VEYA_COLORS.muted} />
      </Pressable>

      {/* WELLNESS CHECK-IN: MOOD + HYDRATION (Inspired by MyTherapy & CaringVillage) */}
      <View style={[styles.sectionCard, VEYA_SHADOWS.card]}>
        <Text style={styles.sectionTitle}>{ui.wellnessTitle}</Text>
        <Text style={styles.moodPrompt}>{ui.moodPrompt}</Text>
        <View style={styles.moodRow}>
          {(
            [
              { id: 'great', emoji: '😊', label: ui.moodGreat },
              { id: 'okay', emoji: '😐', label: ui.moodOkay },
              { id: 'not_good', emoji: '😟', label: ui.moodNotGood },
            ] as const
          ).map((m) => {
            const active = room.wellness.mood === m.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => {
                  triggerHaptic();
                  onLogMood(m.id);
                }}
                style={[
                  styles.moodChip,
                  active && styles.moodChipActive,
                  m.id === 'not_good' && active && { backgroundColor: VEYA_COLORS.roseBg, borderColor: VEYA_COLORS.rose },
                ]}
              >
                <Text style={styles.moodEmoji}>{m.emoji}</Text>
                <Text
                  style={[
                    styles.moodLabel,
                    active && { color: m.id === 'not_good' ? VEYA_COLORS.rose : VEYA_COLORS.teal },
                  ]}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.waterRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.waterTitle}>
              💧 {ui.waterTitle}: {room.wellness.hydrationGlasses} / {room.wellness.hydrationTarget} glasses
            </Text>
            <View style={styles.waterBarBg}>
              <View
                style={[
                  styles.waterBarFill,
                  {
                    width: `${Math.min(
                      100,
                      Math.round((room.wellness.hydrationGlasses / room.wellness.hydrationTarget) * 100)
                    )}%`,
                  },
                ]}
              />
            </View>
          </View>
          <Pressable
            onPress={() => {
              triggerHaptic();
              onLogHydration();
            }}
            style={styles.waterBtn}
          >
            <Text style={styles.waterBtnText}>{ui.waterAddBtn}</Text>
          </Pressable>
        </View>
      </View>

      {/* TODAY'S MEDICINES FULL SCHEDULE LIST (With Visual Pill ID & Refill Request) */}
      <View style={[styles.sectionCard, VEYA_SHADOWS.card]}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>{ui.scheduleTitle}</Text>
          <Text style={styles.sectionCount}>{takenCount}/{totalCount} Done</Text>
        </View>

        <View style={{ gap: 10, marginTop: 8 }}>
          {room.medicines.map((med) => {
            const isTaken = med.status === 'taken';
            const isLow =
              typeof med.pillsRemaining === 'number' &&
              med.pillsRemaining <= (med.refillThreshold || 5);
            return (
              <View
                key={med.id}
                style={[
                  styles.medItemCard,
                  isTaken && styles.medItemCardTaken,
                ]}
              >
                <Pressable
                  onPress={() => handleTapScheduleMedicine(med)}
                  style={styles.medItemMain}
                >
                  <PillVisual
                    shape={med.pillShape}
                    primaryColor={med.pillColor}
                    accentColor={med.pillAccentColor}
                    size={42}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.medItemName, largeText && { fontSize: 17 }]}>
                      {med.name}
                    </Text>
                    <Text style={styles.medItemTime}>
                      {med.time} • {med.dosage}
                    </Text>
                    <Text style={styles.medItemInstr} numberOfLines={2}>
                      {med.instructions}
                    </Text>
                    {isTaken && med.takenAt && (
                      <Text style={styles.medTakenStamp}>✓ Taken at {med.takenAt}</Text>
                    )}
                  </View>
                  <View
                    style={[
                      styles.medStatusBadge,
                      isTaken ? styles.medStatusTaken : styles.medStatusPending,
                    ]}
                  >
                    <Text
                      style={[
                        styles.medStatusText,
                        { color: isTaken ? VEYA_COLORS.success : '#FFFFFF' },
                      ]}
                    >
                      {isTaken ? 'Taken ✓' : 'Take'}
                    </Text>
                  </View>
                </Pressable>

                {isLow && (
                  <View style={styles.refillStrip}>
                    <Text style={styles.refillStripText}>
                      ⚠️ {med.pillsRemaining} pills left
                    </Text>
                    <Pressable
                      onPress={() => onRequestRefill(med)}
                      disabled={Boolean(med.refillRequested)}
                      style={[
                        styles.refillRequestBtn,
                        med.refillRequested && { backgroundColor: VEYA_COLORS.ringOuter },
                      ]}
                    >
                      <Text style={styles.refillRequestText}>
                        {med.refillRequested ? 'Refill Requested ✓' : 'Ask Karthik for Refill'}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>

      {/* FAMILY CARE NOTES */}
      {room.careNotes.length > 0 && (
        <View style={[styles.sectionCard, VEYA_SHADOWS.card]}>
          <Text style={styles.sectionTitle}>Family Care Notes</Text>
          <View style={{ gap: 8, marginTop: 8 }}>
            {room.careNotes.slice(0, 3).map((note) => (
              <View key={note.id} style={styles.careNoteItem}>
                <View style={styles.careNoteTop}>
                  <Text style={styles.careNoteAuthor}>{note.author}</Text>
                  <Text style={styles.careNoteTime}>{note.timestamp}</Text>
                </View>
                <Text style={styles.careNoteBody}>{note.text}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Rolling Hills Countryside Footer matching Reference Image 2 */}
      <CountrysideBackdrop />

      {/* Double-Dose Prevention Guard Modal (Inspired by Medisafe / Hero Health) */}
      <Modal
        visible={Boolean(doubleDoseGuardMed)}
        transparent
        animationType="fade"
        onRequestClose={() => setDoubleDoseGuardMed(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.guardIconWrap}>
              <Ionicons name="shield-checkmark" size={34} color={VEYA_COLORS.teal} />
            </View>
            <Text style={styles.modalTitle}>Already Taken Today</Text>
            <Text style={styles.modalBody}>
              You already marked <Text style={{ fontWeight: '800' }}>{doubleDoseGuardMed?.name}</Text> as
              taken at <Text style={{ fontWeight: '800' }}>{doubleDoseGuardMed?.takenAt || 'earlier today'}</Text>.
              {'\n\n'}To keep you safe from double dosing, please do not take another tablet unless your doctor advised it.
            </Text>
            <Pressable
              onPress={() => setDoubleDoseGuardMed(null)}
              style={styles.modalPrimaryBtn}
            >
              <Text style={styles.modalPrimaryBtnText}>Okay, Thank You</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Quick Schedule Overview Modal from tapping Next Medicine Card */}
      <Modal
        visible={showScheduleModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowScheduleModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '80%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{ui.scheduleTitle}</Text>
              <Pressable onPress={() => setShowScheduleModal(false)}>
                <Ionicons name="close-circle" size={28} color={VEYA_COLORS.muted} />
              </Pressable>
            </View>
            <ScrollView style={{ width: '100%', marginTop: 10 }}>
              {room.medicines.map((m) => (
                <View key={m.id} style={styles.modalMedRow}>
                  <PillVisual
                    shape={m.pillShape}
                    primaryColor={m.pillColor}
                    accentColor={m.pillAccentColor}
                    size={36}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalMedName}>{m.name}</Text>
                    <Text style={styles.modalMedSub}>
                      {m.time} • {m.instructions}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontWeight: '800',
                      fontSize: 12,
                      color: m.status === 'taken' ? VEYA_COLORS.success : VEYA_COLORS.amber,
                    }}
                  >
                    {m.status === 'taken' ? 'Taken ✓' : 'Pending'}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 92,
  },
  autoplayBanner: {
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  autoplayBannerText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13.5,
  },
  emergencyBanner: {
    backgroundColor: VEYA_COLORS.rose,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#FCA5A5',
  },
  emergencyBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emergencyIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyBannerTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 16,
  },
  emergencyBannerSub: {
    color: '#FEE2E2',
    fontSize: 12.5,
    marginTop: 2,
  },
  emergencySafeBtn: {
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  emergencySafeBtnText: {
    color: VEYA_COLORS.roseDark,
    fontWeight: '900',
    fontSize: 14,
  },
  nudgeBanner: {
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 22,
    padding: 14,
    marginBottom: 12,
  },
  nudgeTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  nudgeIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nudgeSender: {
    color: VEYA_COLORS.ringInner,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  nudgeMessage: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
    lineHeight: 21,
  },
  nudgeActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  nudgeHearBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    paddingVertical: 8,
  },
  nudgeHearText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  nudgeGotItBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  nudgeGotItText: {
    color: VEYA_COLORS.teal,
    fontWeight: '900',
    fontSize: 13,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 8,
  },
  greetingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: VEYA_COLORS.greetingBg,
    borderRadius: 999,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 16,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  greetingText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: VEYA_COLORS.tealDark,
  },
  aaButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: VEYA_COLORS.white,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aaButtonActive: {
    backgroundColor: VEYA_COLORS.teal,
    borderColor: VEYA_COLORS.teal,
  },
  aaText: {
    fontSize: 15,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  headlineWrap: {
    alignItems: 'center',
    paddingHorizontal: 8,
    marginTop: 4,
    marginBottom: 6,
  },
  headline: {
    fontSize: 25,
    fontWeight: '700',
    color: VEYA_COLORS.ink,
    textAlign: 'center',
    lineHeight: 33,
    letterSpacing: -0.4,
  },
  headlineLarge: {
    fontSize: 30,
    lineHeight: 39,
  },
  headlineHighlight: {
    color: VEYA_COLORS.teal,
    fontWeight: '900',
  },
  replyCard: {
    marginTop: 14,
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  replyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  replyCardTag: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    color: VEYA_COLORS.muted,
  },
  replyHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: VEYA_COLORS.tealSoft,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  miniActionText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
  },
  listenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  listenPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
  },
  transcriptText: {
    fontSize: 18,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
    marginBottom: 4,
  },
  veyaReplyText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2E3D4D',
    lineHeight: 22,
  },
  replyFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: VEYA_COLORS.borderSoft,
  },
  typeInsteadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: VEYA_COLORS.ink,
    backgroundColor: VEYA_COLORS.white,
  },
  typeInsteadText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 11,
    color: VEYA_COLORS.muted,
    textAlign: 'right',
    lineHeight: 15,
  },
  typeDrawer: {
    marginTop: 12,
    gap: 8,
  },
  micNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: VEYA_COLORS.amberBg,
    borderRadius: 12,
    padding: 10,
  },
  micNoticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: VEYA_COLORS.ink,
  },
  sendBtn: {
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13.5,
  },
  nextMedCard: {
    marginTop: 14,
    backgroundColor: VEYA_COLORS.tealSoft,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: VEYA_COLORS.tealSoftBorder,
  },
  nextMedTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  nextMedBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nextMedTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: VEYA_COLORS.tealDark,
  },
  progressBadge: {
    backgroundColor: 'rgba(13, 102, 92, 0.12)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  progressBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: VEYA_COLORS.tealDark,
  },
  nextMedBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  nextMedName: {
    fontSize: 20,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  nextMedTime: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B4D5E',
    marginTop: 2,
  },
  nextMedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  dosageChip: {
    backgroundColor: VEYA_COLORS.white,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: VEYA_COLORS.tealSoftBorder,
  },
  dosageChipText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
  },
  foodNote: {
    flex: 1,
    fontSize: 12,
    color: VEYA_COLORS.muted,
    fontWeight: '600',
  },
  lowRefillPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
    backgroundColor: VEYA_COLORS.amberBg,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  lowRefillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#92400E',
  },
  nextMedActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  primaryTakeBtn: {
    flex: 1.4,
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 15,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryTakeBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '900',
  },
  snoozeBtn: {
    flex: 1,
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 15,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: VEYA_COLORS.tealSoftBorder,
  },
  snoozeBtnText: {
    color: VEYA_COLORS.teal,
    fontSize: 13,
    fontWeight: '800',
  },
  allDoneInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  allDoneTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  allDoneSub: {
    fontSize: 13,
    color: VEYA_COLORS.muted,
    marginTop: 2,
  },
  sosCard: {
    marginTop: 12,
    backgroundColor: VEYA_COLORS.roseBg,
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: VEYA_COLORS.roseBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sosLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sosCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: VEYA_COLORS.rose,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosMiniTag: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '900',
    marginTop: -2,
  },
  sosCardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: VEYA_COLORS.rose,
  },
  sosCardSub: {
    fontSize: 13,
    fontWeight: '600',
    color: VEYA_COLORS.muted,
  },
  sectionCard: {
    marginTop: 14,
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
    backgroundColor: VEYA_COLORS.tealSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  moodPrompt: {
    fontSize: 13.5,
    color: VEYA_COLORS.muted,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 10,
  },
  moodRow: {
    flexDirection: 'row',
    gap: 8,
  },
  moodChip: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 16,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 4,
  },
  moodChipActive: {
    backgroundColor: VEYA_COLORS.tealSoft,
    borderColor: VEYA_COLORS.teal,
  },
  moodEmoji: {
    fontSize: 22,
  },
  moodLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  waterRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: VEYA_COLORS.borderSoft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  waterTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
    marginBottom: 6,
  },
  waterBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E2EFF7',
    overflow: 'hidden',
  },
  waterBarFill: {
    height: '100%',
    backgroundColor: '#0284C7',
    borderRadius: 4,
  },
  waterBtn: {
    backgroundColor: '#E0F2FE',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  waterBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0369A1',
  },
  medItemCard: {
    backgroundColor: VEYA_COLORS.cream,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  medItemCardTaken: {
    backgroundColor: '#EFF7F4',
    borderColor: VEYA_COLORS.tealSoftBorder,
  },
  medItemMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  medItemName: {
    fontSize: 15,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  medItemTime: {
    fontSize: 12.5,
    fontWeight: '700',
    color: VEYA_COLORS.teal,
    marginTop: 1,
  },
  medItemInstr: {
    fontSize: 12,
    color: VEYA_COLORS.muted,
    marginTop: 2,
  },
  medTakenStamp: {
    fontSize: 11.5,
    fontWeight: '800',
    color: VEYA_COLORS.success,
    marginTop: 3,
  },
  medStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  medStatusTaken: {
    backgroundColor: VEYA_COLORS.successBg,
  },
  medStatusPending: {
    backgroundColor: VEYA_COLORS.teal,
  },
  medStatusText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  refillStrip: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: VEYA_COLORS.borderSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  refillStripText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#92400E',
  },
  refillRequestBtn: {
    backgroundColor: VEYA_COLORS.amberBg,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  refillRequestText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#92400E',
  },
  careNoteItem: {
    backgroundColor: VEYA_COLORS.creamSoft,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
  },
  careNoteTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  careNoteAuthor: {
    fontSize: 12.5,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
  },
  careNoteTime: {
    fontSize: 11.5,
    color: VEYA_COLORS.muted,
  },
  careNoteBody: {
    fontSize: 13.5,
    color: VEYA_COLORS.ink,
    lineHeight: 19,
  },
  modalOverlay: {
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
    borderRadius: 28,
    padding: 22,
    alignItems: 'center',
  },
  guardIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: VEYA_COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalHeaderRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  modalBody: {
    marginTop: 10,
    fontSize: 14.5,
    color: VEYA_COLORS.muted,
    textAlign: 'center',
    lineHeight: 21,
  },
  modalPrimaryBtn: {
    marginTop: 18,
    width: '100%',
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  modalMedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: VEYA_COLORS.borderSoft,
  },
  modalMedName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  modalMedSub: {
    fontSize: 12,
    color: VEYA_COLORS.muted,
    marginTop: 1,
  },
});
