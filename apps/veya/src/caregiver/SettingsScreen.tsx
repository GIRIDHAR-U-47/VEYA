import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FamilyRoomState, LanguageCode } from '@shared/types';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';
import { LANGUAGE_OPTIONS } from '@shared/i18n';
import { SyncConnectionStatus } from '@shared/syncClient';

interface SettingsScreenProps {
  room: FamilyRoomState;
  roomCode: string;
  serverUrl: string;
  syncStatus: SyncConnectionStatus;
  onUpdateConnection: (code: string, url: string) => Promise<void>;
  onUpdateProfiles: (updates: {
    parentName: string;
    caregiverName: string;
    doctorName: string;
    doctorPhone: string;
    preferredLanguage: LanguageCode;
  }) => Promise<void>;
  onResetDemo: () => Promise<void>;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  room,
  roomCode,
  serverUrl,
  syncStatus,
  onUpdateConnection,
  onUpdateProfiles,
  onResetDemo,
}) => {
  const [draftCode, setDraftCode] = useState(roomCode);
  const [draftServer, setDraftServer] = useState(serverUrl);
  const [parentName, setParentName] = useState(room.parentProfile.name);
  const [caregiverName, setCaregiverName] = useState(room.caregiverProfile.name);
  const [doctorName, setDoctorName] = useState(room.doctor.name);
  const [doctorPhone, setDoctorPhone] = useState(room.doctor.phone);
  const [lang, setLang] = useState<LanguageCode>(room.parentProfile.preferredLanguage);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(null), 2600);
  };

  const generateRoomCode = () => {
    const num = Math.floor(100 + Math.random() * 900);
    setDraftCode(`VEYA-${num}`);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Care Circle Settings</Text>
      <Text style={styles.subtitle}>
        Pair Parent & Caregiver devices and customize care details
      </Text>

      {Boolean(savedToast) && (
        <View style={styles.toast}>
          <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
          <Text style={styles.toastText}>{savedToast}</Text>
        </View>
      )}

      {/* REAL-TIME SYNC PAIRING CARD */}
      <View style={[styles.card, VEYA_SHADOWS.card]}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>🔗 Live Family Pairing</Text>
          <View style={styles.liveChip}>
            <View
              style={[
                styles.liveDot,
                { backgroundColor: syncStatus === 'live' ? '#16A34A' : VEYA_COLORS.amber },
              ]}
            />
            <Text style={styles.liveText}>{syncStatus.toUpperCase()}</Text>
          </View>
        </View>
        <Text style={styles.cardHint}>
          Enter the exact same Family Code on Amma's Parent App and your Caregiver App for instant real-time sync.
        </Text>

        <Text style={styles.label}>FAMILY CODE</Text>
        <View style={styles.codeRow}>
          <TextInput
            value={draftCode}
            onChangeText={setDraftCode}
            autoCapitalize="characters"
            style={[styles.input, { flex: 1 }]}
          />
          <Pressable onPress={generateRoomCode} style={styles.genBtn}>
            <Text style={styles.genBtnText}>New Code</Text>
          </Pressable>
        </View>

        <Text style={styles.label}>SYNC SERVER URL</Text>
        <TextInput
          value={draftServer}
          onChangeText={setDraftServer}
          autoCapitalize="none"
          style={styles.input}
        />

        <Pressable
          onPress={async () => {
            await onUpdateConnection(draftCode, draftServer);
            showNotice(`Connected to Family Code ${draftCode.toUpperCase()}`);
          }}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryBtnText}>Connect & Sync</Text>
        </Pressable>
      </View>

      {/* PARENT & CAREGIVER DETAILS */}
      <View style={[styles.card, VEYA_SHADOWS.card]}>
        <Text style={styles.cardTitle}>👵 Parent & Caregiver Profile</Text>

        <Text style={styles.label}>PARENT NAME</Text>
        <TextInput value={parentName} onChangeText={setParentName} style={styles.input} />

        <Text style={styles.label}>PARENT VOICE LANGUAGE</Text>
        <View style={styles.langRow}>
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = lang === opt.code;
            return (
              <Pressable
                key={opt.code}
                onPress={() => setLang(opt.code)}
                style={[styles.langBtn, active && styles.langBtnActive]}
              >
                <Text style={[styles.langBtnText, active && { color: '#FFFFFF' }]}>
                  {opt.shortLabel}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>CAREGIVER NAME</Text>
        <TextInput value={caregiverName} onChangeText={setCaregiverName} style={styles.input} />

        <Text style={styles.label}>FAMILY DOCTOR</Text>
        <TextInput value={doctorName} onChangeText={setDoctorName} style={styles.input} />

        <Text style={styles.label}>DOCTOR PHONE</Text>
        <TextInput value={doctorPhone} onChangeText={setDoctorPhone} style={styles.input} />

        <Pressable
          onPress={async () => {
            await onUpdateProfiles({
              parentName,
              caregiverName,
              doctorName,
              doctorPhone,
              preferredLanguage: lang,
            });
            showNotice('Profile & language synced to Amma’s app');
          }}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryBtnText}>Save Profile Changes</Text>
        </Pressable>
      </View>

      {/* DEMO RESET */}
      <View style={[styles.card, VEYA_SHADOWS.card]}>
        <Text style={styles.cardTitle}>🔄 Demo & Testing</Text>
        <Text style={styles.cardHint}>
          Restore default medicines (75% adherence • Metformin 500mg next at 9:00 PM) across both apps.
        </Text>
        <Pressable
          onPress={async () => {
            await onResetDemo();
            showNotice('Demo data restored across both apps!');
          }}
          style={styles.resetBtn}
        >
          <Ionicons name="refresh" size={17} color={VEYA_COLORS.ink} />
          <Text style={styles.resetBtnText}>Reset Demo State</Text>
        </Pressable>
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
  title: {
    fontSize: 23,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  subtitle: {
    fontSize: 13,
    color: VEYA_COLORS.muted,
    marginTop: 2,
    marginBottom: 14,
  },
  toast: {
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  toastText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  card: {
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  cardHint: {
    fontSize: 12.5,
    color: VEYA_COLORS.muted,
    marginTop: 4,
    lineHeight: 18,
  },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: VEYA_COLORS.tealSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  liveText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: VEYA_COLORS.tealDark,
  },
  label: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: VEYA_COLORS.teal,
    marginTop: 12,
    marginBottom: 5,
  },
  input: {
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: VEYA_COLORS.ink,
  },
  codeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genBtn: {
    backgroundColor: VEYA_COLORS.tealSoft,
    borderWidth: 1,
    borderColor: VEYA_COLORS.tealSoftBorder,
    borderRadius: 13,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  genBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
  },
  langRow: {
    flexDirection: 'row',
    gap: 8,
  },
  langBtn: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 12,
    paddingVertical: 9,
    alignItems: 'center',
  },
  langBtnActive: {
    backgroundColor: VEYA_COLORS.teal,
    borderColor: VEYA_COLORS.teal,
  },
  langBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  primaryBtn: {
    marginTop: 16,
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 15,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 14.5,
  },
  resetBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 15,
    paddingVertical: 12,
  },
  resetBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
});
