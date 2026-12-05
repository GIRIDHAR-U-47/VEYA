import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Modal,
  TextInput,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LanguageCode, MedicineItem, MoodLevel, VeyaAccount } from '@shared/types';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';
import { LANGUAGE_OPTIONS, PARENT_I18N, getCheckInPromptForRoom } from '@shared/i18n';
import { useVeyaSyncRoom } from '@shared/syncClient';
import {
  isWebSpeechRecognitionAvailable,
  speakVeyaText,
  startWebSpeechRecognition,
  stopVeyaSpeech,
} from '@shared/voiceEngine';
import { VeyaBrandMark } from '@shared/components/VeyaBrandMark';
import { ParentHomeScreen } from './ParentHomeScreen';
import { ParentSosScreen } from './ParentSosScreen';
import { FamilyGroupModal } from './FamilyGroupModal';

interface ParentShellProps {
  account: VeyaAccount;
  onSignOut: () => void;
}

export function ParentAppShell({ account, onSignOut }: ParentShellProps) {
  const {
    room,
    loading,
    status,
    error,
    roomCode,
    serverUrl,
    setRoomCode,
    setServerUrl,
    sendAction,
    sendVoiceQuery,
    refreshNow,
  } = useVeyaSyncRoom('parent', account.roomCode, account.id, account.name);

  const [activeTab, setActiveTab] = useState<'home' | 'sos'>('home');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [largeText, setLargeText] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [veyaReply, setVeyaReply] = useState('');
  const [micNotice, setMicNotice] = useState<string | null>(null);

  const [showLangModal, setShowLangModal] = useState(false);
  const [showVoiceFallbackModal, setShowVoiceFallbackModal] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [draftRoom, setDraftRoom] = useState(roomCode);
  const [draftServer, setDraftServer] = useState(serverUrl);
  const [voiceModalInput, setVoiceModalInput] = useState('');

  const stopRecognitionRef = useRef<(() => void) | null>(null);
  const initialSpeakRef = useRef(false);
  const handledRingIdRef = useRef<string | null>(null);
  const handledNudgeIdRef = useRef<string | null>(null);

  // Sync preferred language from room when loaded
  useEffect(() => {
    if (room?.parentProfile?.preferredLanguage) {
      setLanguage(room.parentProfile.preferredLanguage);
    }
  }, [room?.parentProfile?.preferredLanguage]);

  // Initial check-in speech once room loads
  useEffect(() => {
    if (!room || initialSpeakRef.current) return;
    initialSpeakRef.current = true;
    const prompt = getCheckInPromptForRoom(room, room.parentProfile.preferredLanguage || 'en');
    setVeyaReply(prompt);

    const timer = setTimeout(() => {
      speakVeyaText(prompt, room.parentProfile.preferredLanguage || 'en', serverUrl, {
        onStart: () => {
          setAutoplayBlocked(false);
          setIsSpeaking(true);
        },
        onDone: () => setIsSpeaking(false),
        onBlocked: () => setAutoplayBlocked(true),
      });
    }, 400);

    return () => clearTimeout(timer);
  }, [room, serverUrl]);

  // Real-time Remote Voice Check-In Ring from Caregiver
  useEffect(() => {
    const ring = room?.pendingVoiceRing;
    if (!ring || ring.id === handledRingIdRef.current) return;
    handledRingIdRef.current = ring.id;
    setActiveTab('home');
    setTranscript('');
    setVeyaReply(ring.message);
    speakVeyaText(ring.message, ring.language || language, serverUrl, {
      onStart: () => {
        setAutoplayBlocked(false);
        setIsSpeaking(true);
      },
      onDone: () => setIsSpeaking(false),
      onBlocked: () => setAutoplayBlocked(true),
    });
    sendAction('CLEAR_CHECKIN_RING').catch(() => {});
  }, [room?.pendingVoiceRing, language, serverUrl, sendAction]);

  // Real-time Gentle Nudge auto-speak from Caregiver
  useEffect(() => {
    const nudge = room?.activeNudge;
    if (!nudge || nudge.id === handledNudgeIdRef.current) return;
    handledNudgeIdRef.current = nudge.id;
    if (nudge.autoSpeak !== false) {
      speakVeyaText(nudge.message, language, serverUrl, {
        onStart: () => setIsSpeaking(true),
        onDone: () => setIsSpeaking(false),
        onBlocked: () => setAutoplayBlocked(true),
      });
    }
  }, [room?.activeNudge, language, serverUrl]);

  useEffect(() => {
    return () => {
      stopVeyaSpeech();
      stopRecognitionRef.current?.();
    };
  }, []);

  const speakReply = (text: string, langCode: LanguageCode = language) => {
    setAutoplayBlocked(false);
    speakVeyaText(text, langCode, serverUrl, {
      onStart: () => setIsSpeaking(true),
      onDone: () => setIsSpeaking(false),
      onBlocked: () => setAutoplayBlocked(true),
    });
  };

  const handleLanguageSelect = async (nextLang: LanguageCode) => {
    setShowLangModal(false);
    setLanguage(nextLang);
    setTranscript('');
    if (room) {
      const prompt = getCheckInPromptForRoom(room, nextLang);
      setVeyaReply(prompt);
      speakReply(prompt, nextLang);
    }
    await sendAction('SET_LANGUAGE', { language: nextLang }).catch(() => {});
  };

  const handleVoiceQuery = async (query: string) => {
    if (!query.trim()) return;
    setTranscript(query);
    setMicNotice(null);
    try {
      const res = await sendVoiceQuery(query, language);
      setVeyaReply(res.replyText);
      speakReply(res.replyText, language);
      if (res.actionTaken === 'emergency_alerted') {
        setActiveTab('sos');
      }
    } catch {
      setMicNotice('Could not sync with server right now.');
    }
  };

  const handleMicPress = () => {
    stopVeyaSpeech();
    setIsSpeaking(false);
    setMicNotice(null);

    if (isListening) {
      stopRecognitionRef.current?.();
      setIsListening(false);
      return;
    }

    if (isWebSpeechRecognitionAvailable()) {
      const stopFn = startWebSpeechRecognition(language, {
        onStart: () => setIsListening(true),
        onResult: (text) => {
          setIsListening(false);
          handleVoiceQuery(text);
        },
        onError: (err) => {
          setIsListening(false);
          setMicNotice(
            err === 'not-allowed'
              ? 'Microphone permission blocked. Use quick buttons or type below.'
              : 'Voice input paused. Tap a quick button or type below.'
          );
          setShowVoiceFallbackModal(true);
        },
        onEnd: () => setIsListening(false),
      });
      if (stopFn) {
        stopRecognitionRef.current = stopFn;
        return;
      }
    }

    // Native Expo Go / non-WebSpeech browser -> crisp guided voice simulator & text prompt
    setShowVoiceFallbackModal(true);
  };

  const handleMarkTaken = async (med?: MedicineItem) => {
    const target = med || room?.medicines.find((m) => m.status === 'pending');
    const ui = PARENT_I18N[language];
    setTranscript(ui.quickYesQuery);
    await sendAction('MARK_DOSE_TAKEN', {
      medicineId: target?.id,
      source: 'Parent App',
    });
    const medName = target?.name || 'your medicine';
    const msg =
      language === 'ta'
        ? `ரொம்ப நல்லது அம்மா! ${medName} போட்டுட்டீங்கனு குறிச்சுட்டேன். கொஞ்சம் தண்ணி குடிங்க.`
        : language === 'hi'
        ? `बहुत बढ़िया अम्मा! मैंने ${medName} को दर्ज कर लिया है। थोड़ा पानी पी लीजिए।`
        : language === 'kn'
        ? `ತುಂಬಾ ಒಳ್ಳೆಯದು ಅಮ್ಮ! ${medName} ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ ಎಂದು ಗುರುತಿಸಿದ್ದೇನೆ. ಸ್ವಲ್ಪ ನೀರು ಕುಡಿಯಿರಿ.`
        : `Good job, Mom! I have marked your ${medName} as taken. Please drink some water.`;
    setVeyaReply(msg);
    speakReply(msg, language);
  };

  const handleSnooze15 = async (med?: MedicineItem) => {
    await sendAction('SNOOZE_DOSE', { medicineId: med?.id, minutes: 15 });
    const msg =
      language === 'ta'
        ? 'சரி அம்மா, 15 நிமிஷம் கழிச்சு மறுபடி ஞாபகப்படுத்துறேன்.'
        : language === 'hi'
        ? 'ठीक है अम्मा, मैं 15 मिनट बाद फिर याद दिलाऊँगी।'
        : language === 'kn'
        ? 'ಸರಿ ಅಮ್ಮ, 15 ನಿಮಿಷಗಳ ನಂತರ ಮತ್ತೆ ನೆನಪಿಸುತ್ತೇನೆ.'
        : `Okay Mom, I will remind you again in 15 minutes.`;
    setVeyaReply(msg);
    speakReply(msg, language);
  };

  const handleTriggerSos = async (reason: string) => {
    await sendAction('TRIGGER_SOS', { reason, source: 'Parent SOS Screen' });
    const caregiverName = room?.caregiverProfile.name || 'Karthik';
    const msg =
      language === 'ta'
        ? `பயப்படாதீங்க அம்மா! ${caregiverName}-க்கு உடனே அவசர தகவல் அனுப்பிட்டேன்.`
        : language === 'hi'
        ? `घबराइए मत अम्मा! मैंने ${caregiverName} को तुरंत इमरजेंसी संदेश भेज दिया है।`
        : language === 'kn'
        ? `ಭಯಪಡಬೇಡಿ ಅಮ್ಮ! ${caregiverName} ಅವರಿಗೆ ತುರ್ತು ಸಂದೇಶ ಕಳುಹಿಸಿದ್ದೇನೆ.`
        : `Help alert sent to ${caregiverName}, Mom! Stay calm, ${caregiverName} is calling you now.`;
    setVeyaReply(msg);
    speakReply(msg, language);
  };

  const handleResolveSos = async () => {
    await sendAction('RESOLVE_SOS', { resolvedBy: room?.parentProfile.honorific || 'Amma' });
    const msg =
      language === 'ta'
        ? 'நீங்க பாதுகாப்பா இருக்கீங்கனு தெரிஞ்சு ரொம்ப சந்தோஷம் அம்மா.'
        : language === 'hi'
        ? 'आप सुरक्षित हैं यह जानकर अच्छा लगा अम्मा।'
        : language === 'kn'
        ? 'ನೀವು ಸುರಕ್ಷಿತವಾಗಿದ್ದೀರಿ ಎಂದು ತಿಳಿದು ಸಂತೋಷವಾಯಿತು ಅಮ್ಮ.'
        : 'I am so glad you are safe, Mom. Emergency alert cleared.';
    setVeyaReply(msg);
    speakReply(msg, language);
  };

  const activeLangObj =
    LANGUAGE_OPTIONS.find((l) => l.code === language) || LANGUAGE_OPTIONS[0];
  const ui = PARENT_I18N[language];

  if (loading && !room) {
    return (
      <SafeAreaView style={styles.loadingWrap}>
        <VeyaBrandMark size={36} />
        <ActivityIndicator size="large" color={VEYA_COLORS.teal} style={{ marginTop: 22 }} />
        <Text style={styles.loadingText}>Connecting to VEYA Care Circle...</Text>
        {Boolean(error) && <Text style={styles.loadingErr}>{error}</Text>}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />

      <View style={styles.appFrame}>
        {/* TOP HEADER BAR matching Reference Images 1 & 2 */}
        <View style={styles.header}>
          <Pressable onPress={() => setActiveTab('home')}>
            <VeyaBrandMark size={26} />
          </Pressable>

          <View style={styles.headerRight}>
            <Pressable
              onPress={() => setShowFamilyModal(true)}
              style={styles.syncPill}
            >
              <Ionicons name="people-outline" size={14} color={VEYA_COLORS.tealDark} />
              <Text style={styles.syncPillText}>
                Family ({(room?.members || []).filter((m) => m.status === 'approved').length})
              </Text>
              {(room?.members || []).some((m) => m.status === 'pending') && (
                <View style={styles.pendingBadge}>
                  <Text style={styles.pendingBadgeText}>
                    {(room?.members || []).filter((m) => m.status === 'pending').length}
                  </Text>
                </View>
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                setDraftRoom(roomCode);
                setDraftServer(serverUrl);
                setShowSyncModal(true);
              }}
              style={styles.syncPill}
            >
              <View
                style={[
                  styles.syncDot,
                  {
                    backgroundColor:
                      status === 'live'
                        ? '#16A34A'
                        : status === 'polling'
                        ? VEYA_COLORS.amber
                        : VEYA_COLORS.rose,
                  },
                ]}
              />
              <Text style={styles.syncPillText}>
                {room?.presence?.caregiverOnline
                  ? `${room.presence.onlineCaregiverCount || 1} Live`
                  : roomCode}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setShowLangModal(true)}
              style={[styles.langDropdown, VEYA_SHADOWS.card]}
            >
              <Ionicons name="globe-outline" size={16} color={VEYA_COLORS.teal} />
              <Text style={styles.langDropdownText}>{activeLangObj.shortLabel}</Text>
              <Ionicons name="chevron-down" size={14} color={VEYA_COLORS.teal} />
            </Pressable>
          </View>
        </View>

        {/* ACTIVE SCREEN */}
        <View style={{ flex: 1 }}>
          {room && activeTab === 'home' ? (
            <ParentHomeScreen
              room={room}
              language={language}
              isListening={isListening}
              isSpeaking={isSpeaking}
              transcript={transcript}
              veyaReply={veyaReply || getCheckInPromptForRoom(room, language)}
              autoplayBlocked={autoplayBlocked}
              micNotice={micNotice}
              largeText={largeText}
              onToggleLargeText={() => setLargeText((prev) => !prev)}
              onMicPress={handleMicPress}
              onVoiceQuery={handleVoiceQuery}
              onReplaySpeech={(txt) => {
                if (isSpeaking) {
                  stopVeyaSpeech();
                  setIsSpeaking(false);
                } else {
                  speakReply(txt || veyaReply || getCheckInPromptForRoom(room, language));
                }
              }}
              onMarkTaken={handleMarkTaken}
              onSnooze15={handleSnooze15}
              onRequestRefill={async (med) => {
                await sendAction('REQUEST_REFILL', {
                  medicineId: med.id,
                  requestedBy: room.parentProfile.honorific,
                });
                const ack = `I have asked ${room.caregiverProfile.name} to refill your ${med.name}.`;
                setVeyaReply(ack);
                speakReply(ack);
              }}
              onDismissNudge={async () => {
                await sendAction('DISMISS_NUDGE');
              }}
              onResolveEmergency={handleResolveSos}
              onOpenSos={() => setActiveTab('sos')}
              onLogMood={async (mood: MoodLevel) => {
                await sendAction('LOG_MOOD', { mood });
                const msg =
                  mood === 'not_good'
                    ? `I have let ${room.caregiverProfile.name} know you are not feeling well, Mom. Please rest.`
                    : `Thank you for sharing, Mom! ${room.caregiverProfile.name} loves seeing your update.`;
                setVeyaReply(msg);
                speakReply(msg);
              }}
              onLogHydration={async () => {
                await sendAction('LOG_HYDRATION', { delta: 1 });
              }}
              onTriggerCheckIn={() => {
                const prompt = getCheckInPromptForRoom(room, language);
                setTranscript('');
                setVeyaReply(prompt);
                speakReply(prompt, language);
              }}
            />
          ) : room ? (
            <ParentSosScreen
              room={room}
              onTriggerSos={handleTriggerSos}
              onResolveSos={handleResolveSos}
              onBackHome={() => setActiveTab('home')}
              largeText={largeText}
            />
          ) : null}
        </View>

        {/* BOTTOM 2-TAB PILL DOCK matching Reference Image 2 Left Phone */}
        <View style={[styles.bottomDock, VEYA_SHADOWS.floating]}>
          <Pressable
            onPress={() => setActiveTab('home')}
            style={[
              styles.dockTab,
              activeTab === 'home' ? styles.dockTabActive : styles.dockTabInactive,
            ]}
          >
            <Ionicons
              name="home"
              size={20}
              color={activeTab === 'home' ? '#FFFFFF' : VEYA_COLORS.teal}
            />
            <Text
              style={[
                styles.dockLabel,
                { color: activeTab === 'home' ? '#FFFFFF' : VEYA_COLORS.teal },
              ]}
            >
              {ui.homeTab}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('sos')}
            style={[
              styles.dockTab,
              activeTab === 'sos' || room?.emergency.active
                ? styles.dockTabSosActive
                : styles.dockTabInactive,
            ]}
          >
            <Ionicons
              name="call"
              size={20}
              color={
                activeTab === 'sos' || room?.emergency.active
                  ? '#FFFFFF'
                  : VEYA_COLORS.rose
              }
            />
            <Text
              style={[
                styles.dockLabel,
                {
                  color:
                    activeTab === 'sos' || room?.emergency.active
                      ? '#FFFFFF'
                      : VEYA_COLORS.ink,
                },
              ]}
            >
              {ui.sosTab}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* LANGUAGE PICKER MODAL */}
      <Modal
        visible={showLangModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLangModal(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setShowLangModal(false)}>
          <View style={styles.langModalCard}>
            <Text style={styles.modalHeading}>Choose VEYA Language</Text>
            <Text style={styles.modalSubheading}>
              VEYA speaks & listens in your preferred language
            </Text>
            <View style={{ gap: 10, width: '100%', marginTop: 14 }}>
              {LANGUAGE_OPTIONS.map((opt) => {
                const selected = opt.code === language;
                return (
                  <Pressable
                    key={opt.code}
                    onPress={() => handleLanguageSelect(opt.code)}
                    style={[
                      styles.langOptionBtn,
                      selected && styles.langOptionBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.langOptionText,
                        selected && { color: '#FFFFFF' },
                      ]}
                    >
                      {opt.nativeLabel} ({opt.shortLabel})
                    </Text>
                    {selected && <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* VOICE INPUT / QUICK PHRASES FALLBACK MODAL (for native Expo Go or blocked mic) */}
      <Modal
        visible={showVoiceFallbackModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowVoiceFallbackModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.langModalCard}>
            <View style={styles.modalTopRow}>
              <Text style={styles.modalHeading}>Talk to VEYA</Text>
              <Pressable onPress={() => setShowVoiceFallbackModal(false)}>
                <Ionicons name="close-circle" size={28} color={VEYA_COLORS.muted} />
              </Pressable>
            </View>
            <Text style={styles.modalSubheading}>
              Tap a phrase or type what you want to say to VEYA:
            </Text>

            <View style={{ width: '100%', gap: 8, marginTop: 12 }}>
              {[
                ui.quickYesQuery,
                ui.quickNotYetQuery,
                ui.quickNextQuery,
                'I drank water',
                'I feel dizzy, help me',
              ].map((phrase) => (
                <Pressable
                  key={phrase}
                  onPress={() => {
                    setShowVoiceFallbackModal(false);
                    handleVoiceQuery(phrase);
                  }}
                  style={styles.phraseChip}
                >
                  <Ionicons name="chatbubble" size={16} color={VEYA_COLORS.teal} />
                  <Text style={styles.phraseChipText}>“{phrase}”</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.modalInputRow}>
              <TextInput
                value={voiceModalInput}
                onChangeText={setVoiceModalInput}
                placeholder={ui.typePlaceholder}
                placeholderTextColor={VEYA_COLORS.muted}
                style={styles.modalInput}
              />
              <Pressable
                onPress={() => {
                  const val = voiceModalInput.trim();
                  if (!val) return;
                  setVoiceModalInput('');
                  setShowVoiceFallbackModal(false);
                  handleVoiceQuery(val);
                }}
                style={styles.modalSendBtn}
              >
                <Ionicons name="send" size={16} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* REAL-TIME FAMILY PAIRING / SERVER MODAL */}
      <Modal
        visible={showSyncModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSyncModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.langModalCard}>
            <View style={styles.modalTopRow}>
              <Text style={styles.modalHeading}>Family Sync Connection</Text>
              <Pressable onPress={() => setShowSyncModal(false)}>
                <Ionicons name="close-circle" size={28} color={VEYA_COLORS.muted} />
              </Pressable>
            </View>
            <Text style={styles.modalSubheading}>
              Status: {status.toUpperCase()} • Parent & Caregiver apps with the same Family Code sync in real time.
            </Text>

            <Text style={styles.fieldLabel}>Family Pairing Code</Text>
            <TextInput
              value={draftRoom}
              onChangeText={setDraftRoom}
              autoCapitalize="characters"
              style={styles.fieldInput}
            />

            <Text style={styles.fieldLabel}>Sync Server URL</Text>
            <TextInput
              value={draftServer}
              onChangeText={setDraftServer}
              autoCapitalize="none"
              style={styles.fieldInput}
            />

            <Pressable
              onPress={async () => {
                await setRoomCode(draftRoom);
                await setServerUrl(draftServer);
                setShowSyncModal(false);
                refreshNow();
              }}
              style={styles.saveSyncBtn}
            >
              <Text style={styles.saveSyncBtnText}>Save & Reconnect</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setShowSyncModal(false);
                onSignOut();
              }}
              style={[styles.saveSyncBtn, { backgroundColor: VEYA_COLORS.dangerSoft, marginTop: 10 }]}
            >
              <Text style={[styles.saveSyncBtnText, { color: VEYA_COLORS.danger }]}>
                Sign Out / Switch Account
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {room && (
        <FamilyGroupModal
          visible={showFamilyModal}
          room={room}
          onClose={() => setShowFamilyModal(false)}
          onApprove={(caregiverId) => sendAction('APPROVE_CAREGIVER', { caregiverId })}
          onReject={(caregiverId) => sendAction('REJECT_CAREGIVER', { caregiverId })}
          onUpdatePermissions={(caregiverId, permissions) =>
            sendAction('UPDATE_CAREGIVER_PERMISSIONS', { caregiverId, permissions })
          }
          onRemoveMember={(caregiverId) => sendAction('REMOVE_CAREGIVER', { caregiverId })}
          onRegenerateCode={() => sendAction('REGENERATE_GROUP_CODE')}
          onSignOut={() => {
            setShowFamilyModal(false);
            onSignOut();
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
    alignItems: 'center',
  },
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : undefined,
    backgroundColor: VEYA_COLORS.cream,
  },
  loadingWrap: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 14,
    fontSize: 16,
    fontWeight: '700',
    color: VEYA_COLORS.teal,
  },
  loadingErr: {
    marginTop: 8,
    fontSize: 13,
    color: VEYA_COLORS.rose,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: VEYA_COLORS.cream,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: VEYA_COLORS.white,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  syncPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  langDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: VEYA_COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  langDropdownText: {
    fontSize: 13,
    fontWeight: '800',
    color: VEYA_COLORS.tealDark,
  },
  bottomDock: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 18 : 12,
    backgroundColor: 'rgba(255, 253, 248, 0.96)',
    borderTopWidth: 1,
    borderTopColor: VEYA_COLORS.borderSoft,
  },
  dockTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 999,
  },
  dockTabActive: {
    backgroundColor: VEYA_COLORS.teal,
  },
  dockTabSosActive: {
    backgroundColor: VEYA_COLORS.rose,
  },
  dockTabInactive: {
    backgroundColor: '#F3EEE1',
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
  },
  dockLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 42, 57, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  langModalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 28,
    padding: 22,
    alignItems: 'center',
  },
  modalTopRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalHeading: {
    fontSize: 19,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  modalSubheading: {
    fontSize: 13,
    color: VEYA_COLORS.muted,
    marginTop: 4,
    textAlign: 'center',
  },
  langOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  langOptionBtnActive: {
    backgroundColor: VEYA_COLORS.teal,
    borderColor: VEYA_COLORS.teal,
  },
  langOptionText: {
    fontSize: 16,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  phraseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: VEYA_COLORS.tealSoft,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: VEYA_COLORS.tealSoftBorder,
  },
  phraseChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: VEYA_COLORS.tealDark,
  },
  modalInputRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    marginTop: 14,
  },
  modalInput: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: VEYA_COLORS.ink,
  },
  modalSendBtn: {
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 14,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  fieldLabel: {
    alignSelf: 'flex-start',
    fontSize: 12,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
    marginTop: 14,
    marginBottom: 4,
  },
  fieldInput: {
    width: '100%',
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: VEYA_COLORS.ink,
  },
  saveSyncBtn: {
    marginTop: 18,
    width: '100%',
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveSyncBtnText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 15,
  },
  pendingBadge: {
    backgroundColor: VEYA_COLORS.danger,
    borderRadius: 999,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
});
