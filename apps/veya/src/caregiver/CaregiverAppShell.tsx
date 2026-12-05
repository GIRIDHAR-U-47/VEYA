import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Modal,
  TextInput,
  ActivityIndicator,
  Platform,
  Linking,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  CaregiverPermissions,
  FamilyRoomState,
  MedicineItem,
  VeyaAccount,
} from '@shared/types';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';
import { SyncConnectionStatus } from '@shared/syncClient';
import { VeyaBrandMark } from '@shared/components/VeyaBrandMark';
import { CaregiverAvatar } from '@shared/components/VeyaIllustrations';
import { DashboardScreen } from './DashboardScreen';
import { CaregiverHomeScreen } from './CaregiverHomeScreen';
import { AlertsScreen } from './AlertsScreen';
import { SettingsScreen } from './SettingsScreen';
import { AddMedicineModal } from './AddMedicineModal';

type CaregiverTab = 'home' | 'dashboard' | 'alerts' | 'settings';

interface CaregiverShellProps {
  account: VeyaAccount;
  permissions: CaregiverPermissions;
  room: FamilyRoomState | null;
  loading: boolean;
  status: SyncConnectionStatus;
  error: string | null;
  roomCode: string;
  serverUrl: string;
  setRoomCode: (code: string) => Promise<void>;
  setServerUrl: (url: string) => Promise<void>;
  sendAction: (type: string, payload?: Record<string, any>) => Promise<any>;
  fetchWhatsappSummary: () => Promise<string>;
  refreshNow: () => Promise<void>;
  onSignOut: () => void;
}

export function CaregiverAppShell({
  account,
  permissions,
  room,
  loading,
  status,
  error,
  roomCode,
  serverUrl,
  setRoomCode,
  setServerUrl,
  sendAction,
  fetchWhatsappSummary,
  refreshNow,
  onSignOut,
}: CaregiverShellProps) {

  const [activeTab, setActiveTab] = useState<CaregiverTab>('dashboard');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showVitalsModal, setShowVitalsModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Vitals form state
  const [systolic, setSystolic] = useState('126');
  const [diastolic, setDiastolic] = useState('80');
  const [sugar, setSugar] = useState('118');
  const [heartRate, setHeartRate] = useState('74');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handleToggleTaken = async (med: MedicineItem) => {
    triggerHaptic();
    if (med.status === 'taken') {
      await sendAction('UNDO_DOSE', { medicineId: med.id, source: 'Caregiver App' });
      showToast(`${med.name} marked as Pending`);
    } else {
      await sendAction('MARK_DOSE_TAKEN', { medicineId: med.id, source: 'Caregiver App' });
      showToast(`Confirmed ${med.name} as Taken`);
    }
  };

  const handleOpenAlerts = async () => {
    setActiveTab('alerts');
    if (room && room.unreadAlertCount > 0) {
      await sendAction('MARK_ALERTS_READ').catch(() => {});
    }
  };

  if (loading && !room) {
    return (
      <SafeAreaView style={styles.loadingWrap}>
        <VeyaBrandMark size={36} />
        <ActivityIndicator size="large" color={VEYA_COLORS.teal} style={{ marginTop: 22 }} />
        <Text style={styles.loadingText}>Connecting to Caregiver Dashboard...</Text>
        {Boolean(error) && <Text style={styles.loadingErr}>{error}</Text>}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />

      <View style={styles.appFrame}>
        {/* TOP HEADER matching Reference Image 2 Right Phone */}
        <View style={styles.header}>
          <Pressable onPress={() => setActiveTab('dashboard')}>
            <VeyaBrandMark size={26} />
          </Pressable>

          <View style={styles.headerRight}>
            <View style={styles.syncChip}>
              <View
                style={[
                  styles.syncDot,
                  {
                    backgroundColor: room?.presence?.parentOnline
                      ? '#16A34A'
                      : status === 'live'
                      ? '#0D665C'
                      : VEYA_COLORS.amber,
                  },
                ]}
              />
              <Text style={styles.syncChipText}>
                {room?.presence?.parentOnline ? 'Amma Live' : roomCode}
              </Text>
            </View>

            <Pressable
              onPress={() => setActiveTab('settings')}
              style={styles.avatarBtn}
            >
              <CaregiverAvatar size={36} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: VEYA_COLORS.tealDark }}>
                {account.name.split(' ')[0]}
              </Text>
              <Ionicons name="chevron-down" size={14} color={VEYA_COLORS.muted} />
            </Pressable>
            <Pressable
              onPress={onSignOut}
              style={{
                padding: 8,
                borderRadius: 999,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: VEYA_COLORS.borderSoft,
              }}
            >
              <Ionicons name="log-out-outline" size={16} color={VEYA_COLORS.danger} />
            </Pressable>
          </View>
        </View>

        {/* Live Action Toast */}
        {Boolean(toast) && (
          <View style={[styles.toastBanner, VEYA_SHADOWS.card]}>
            <Ionicons name="sparkles" size={16} color={VEYA_COLORS.ringOuter} />
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        )}

        {/* URGENT SOS BANNER ACROSS ALL TABS */}
        {room?.emergency.active && (
          <View style={[styles.sosGlobalBanner, VEYA_SHADOWS.card]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <Ionicons name="warning" size={24} color="#FFFFFF" />
              <View style={{ flex: 1 }}>
                <Text style={styles.sosBannerTitle}>
                  SOS ALERT • {room.parentProfile.name}
                </Text>
                <Text style={styles.sosBannerSub} numberOfLines={2}>
                  {room.emergency.reason} ({room.emergency.timestamp})
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
              <Pressable
                onPress={() =>
                  Linking.openURL(`tel:${room.parentProfile.phone.replace(/\s+/g, '')}`).catch(() => {})
                }
                style={styles.sosCallBtn}
              >
                <Ionicons name="call" size={14} color="#FFFFFF" />
                <Text style={styles.sosCallBtnText}>Call Amma</Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  await sendAction('RESOLVE_SOS', { resolvedBy: room.caregiverProfile.name });
                  showToast('Emergency resolved & synced');
                }}
                style={styles.sosResolveBtn}
              >
                <Text style={styles.sosResolveBtnText}>Mark Safe</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* ACTIVE TAB CONTENT */}
        <View style={{ flex: 1 }}>
          {room && activeTab === 'dashboard' && (
            <DashboardScreen
              room={room}
              onOpenAddModal={() => {
                if (!permissions.canAddMedicine) {
                  showToast('Parent has set your account to view-only for adding medicines.');
                  return;
                }
                setShowAddModal(true);
              }}
              onToggleTaken={handleToggleTaken}
              onMarkMissed={async (med) => {
                await sendAction('MARK_DOSE_MISSED', { medicineId: med.id });
                showToast(`${med.name} marked as Missed`);
              }}
              onDeleteMedicine={async (med) => {
                if (!permissions.canDeleteMedicine) {
                  showToast('Parent has restricted removing medicines for your account.');
                  return;
                }
                await sendAction('DELETE_MEDICINE', { medicineId: med.id });
                showToast(`Removed ${med.name}`);
              }}
              onNudgeAmma={async (med) => {
                if (!permissions.canSendReminders) {
                  showToast('Parent has restricted sending reminders for your account.');
                  return;
                }
                const msg = `${room.parentProfile.honorific}, please remember to take your ${med.name} (${med.time}) with water.`;
                await sendAction('SEND_NUDGE', {
                  message: msg,
                  senderName: account.name,
                });
                showToast(`Gentle reminder sent to ${room.parentProfile.honorific}'s phone!`);
              }}
              onRestockMedicine={async (med) => {
                if (!permissions.canEditMedicine) {
                  showToast('Parent has restricted editing medicines for your account.');
                  return;
                }
                await sendAction('RESTOCK_MEDICINE', { medicineId: med.id, addCount: 30 });
                showToast(`Restocked +30 pills for ${med.name}`);
              }}
              onOpenAlertsTab={handleOpenAlerts}
              onOpenVitalsModal={() => {
                setSystolic(String(room.vitals.bloodPressure.systolic));
                setDiastolic(String(room.vitals.bloodPressure.diastolic));
                setSugar(String(room.vitals.bloodSugar.value));
                setHeartRate(String(room.vitals.heartRate.bpm));
                setShowVitalsModal(true);
              }}
            />
          )}

          {room && activeTab === 'home' && (
            <CaregiverHomeScreen
              room={room}
              onRingVoiceCheckIn={async () => {
                if (!permissions.canSendReminders) {
                  showToast('Parent has restricted sending voice check-ins for your account.');
                  return;
                }
                triggerHaptic();
                await sendAction('TRIGGER_CHECKIN_RING');
                showToast("Triggered live voice check-in on Amma's phone!");
              }}
              onSendNudge={async (message) => {
                if (!permissions.canSendReminders) {
                  showToast('Parent has restricted sending reminders for your account.');
                  return;
                }
                await sendAction('SEND_NUDGE', {
                  message,
                  senderName: account.name,
                });
                showToast("Nudge delivered to Amma's Parent App!");
              }}
              onRestockMedicine={async (med) => {
                if (!permissions.canEditMedicine) {
                  showToast('Parent has restricted editing medicines for your account.');
                  return;
                }
                await sendAction('RESTOCK_MEDICINE', { medicineId: med.id, addCount: 30 });
                showToast(`Restocked +30 pills for ${med.name}`);
              }}
              onAddCareNote={async (text) => {
                await sendAction('ADD_CARE_NOTE', {
                  author: account.name,
                  text,
                });
                showToast('Care note shared with family & Amma');
              }}
              onOpenVitalsModal={() => setShowVitalsModal(true)}
              onFetchSummary={fetchWhatsappSummary}
            />
          )}

          {room && activeTab === 'alerts' && (
            <AlertsScreen
              room={room}
              onAcknowledgeSos={async () => {
                await sendAction('ACKNOWLEDGE_SOS');
                showToast("Notified Amma that you're calling");
              }}
              onResolveSos={async () => {
                await sendAction('RESOLVE_SOS', { resolvedBy: room.caregiverProfile.name });
                showToast('Emergency resolved');
              }}
              onMarkAllRead={async () => {
                await sendAction('MARK_ALERTS_READ');
              }}
            />
          )}

          {room && activeTab === 'settings' && (
            <SettingsScreen
              room={room}
              roomCode={roomCode}
              serverUrl={serverUrl}
              syncStatus={status}
              onUpdateConnection={async (code, url) => {
                await setRoomCode(code);
                await setServerUrl(url);
                refreshNow();
              }}
              onUpdateProfiles={async (updates) => {
                await sendAction('UPDATE_PROFILE', {
                  parentProfile: {
                    name: updates.parentName,
                    preferredLanguage: updates.preferredLanguage,
                  },
                  caregiverProfile: {
                    name: updates.caregiverName,
                  },
                  doctor: {
                    name: updates.doctorName,
                    phone: updates.doctorPhone,
                  },
                });
              }}
              onResetDemo={async () => {
                await sendAction('RESET_DEMO');
                showToast('Demo state restored across both apps');
              }}
            />
          )}
        </View>

        {/* 4-TAB BOTTOM BAR matching Reference Image 2 Right Phone */}
        <View style={[styles.bottomBar, VEYA_SHADOWS.floating]}>
          <Pressable
            onPress={() => setActiveTab('home')}
            style={[styles.tabBtn, activeTab === 'home' && styles.tabBtnActive]}
          >
            <Ionicons
              name={activeTab === 'home' ? 'home' : 'home-outline'}
              size={20}
              color={activeTab === 'home' ? VEYA_COLORS.teal : VEYA_COLORS.muted}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'home' && styles.tabLabelActive,
              ]}
            >
              Home
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('dashboard')}
            style={[styles.tabBtn, activeTab === 'dashboard' && styles.tabBtnActive]}
          >
            <Ionicons
              name={activeTab === 'dashboard' ? 'stats-chart' : 'stats-chart-outline'}
              size={20}
              color={activeTab === 'dashboard' ? VEYA_COLORS.teal : VEYA_COLORS.muted}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'dashboard' && styles.tabLabelActive,
              ]}
            >
              Dashboard
            </Text>
          </Pressable>

          <Pressable
            onPress={handleOpenAlerts}
            style={[styles.tabBtn, activeTab === 'alerts' && styles.tabBtnActive]}
          >
            <View style={{ position: 'relative' }}>
              <Ionicons
                name={activeTab === 'alerts' ? 'notifications' : 'notifications-outline'}
                size={20}
                color={activeTab === 'alerts' ? VEYA_COLORS.teal : VEYA_COLORS.muted}
              />
              {((room?.unreadAlertCount || 0) > 0 || room?.emergency.active) && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {room?.emergency.active ? '!' : Math.min(9, room?.unreadAlertCount || 1)}
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'alerts' && styles.tabLabelActive,
              ]}
            >
              Alerts
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('settings')}
            style={[styles.tabBtn, activeTab === 'settings' && styles.tabBtnActive]}
          >
            <Ionicons
              name={activeTab === 'settings' ? 'settings' : 'settings-outline'}
              size={20}
              color={activeTab === 'settings' ? VEYA_COLORS.teal : VEYA_COLORS.muted}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'settings' && styles.tabLabelActive,
              ]}
            >
              Settings
            </Text>
          </Pressable>
        </View>
      </View>

      {/* ADD MEDICINE MODAL */}
      {room && (
        <AddMedicineModal
          visible={showAddModal}
          existingMedicines={room.medicines}
          onClose={() => setShowAddModal(false)}
          onSave={async (med) => {
            const res = await sendAction('ADD_MEDICINE', med);
            const warnCount = res?.meta?.safetyWarnings?.length || 0;
            showToast(
              warnCount > 0
                ? `Added ${med.name} (${warnCount} safety note checked)`
                : `Added ${med.name} • Synced to Amma's phone!`
            );
          }}
        />
      )}

      {/* LOG VITALS MODAL */}
      <Modal
        visible={showVitalsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowVitalsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.vitalsCard}>
            <View style={styles.vitalsHeader}>
              <Text style={styles.vitalsTitle}>Log Amma's Vitals</Text>
              <Pressable onPress={() => setShowVitalsModal(false)}>
                <Ionicons name="close-circle" size={26} color={VEYA_COLORS.muted} />
              </Pressable>
            </View>

            <View style={styles.vitalsGrid}>
              <View style={{ flex: 1 }}>
                <Text style={styles.vitalFieldLabel}>BP SYSTOLIC</Text>
                <TextInput
                  value={systolic}
                  onChangeText={setSystolic}
                  keyboardType="numeric"
                  style={styles.vitalInput}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.vitalFieldLabel}>BP DIASTOLIC</Text>
                <TextInput
                  value={diastolic}
                  onChangeText={setDiastolic}
                  keyboardType="numeric"
                  style={styles.vitalInput}
                />
              </View>
            </View>

            <View style={styles.vitalsGrid}>
              <View style={{ flex: 1 }}>
                <Text style={styles.vitalFieldLabel}>BLOOD SUGAR (mg/dL)</Text>
                <TextInput
                  value={sugar}
                  onChangeText={setSugar}
                  keyboardType="numeric"
                  style={styles.vitalInput}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.vitalFieldLabel}>HEART RATE (BPM)</Text>
                <TextInput
                  value={heartRate}
                  onChangeText={setHeartRate}
                  keyboardType="numeric"
                  style={styles.vitalInput}
                />
              </View>
            </View>

            <Pressable
              onPress={async () => {
                await sendAction('LOG_VITALS', {
                  systolic: Number(systolic) || 126,
                  diastolic: Number(diastolic) || 80,
                  sugar: Number(sugar) || 118,
                  heartRate: Number(heartRate) || 74,
                });
                setShowVitalsModal(false);
                showToast('Vitals updated & logged');
              }}
              style={styles.vitalsSaveBtn}
            >
              <Text style={styles.vitalsSaveText}>Save Vitals</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
    gap: 10,
  },
  syncChip: {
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
  syncChipText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  avatarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  toastBanner: {
    marginHorizontal: 18,
    marginBottom: 8,
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
    flex: 1,
  },
  sosGlobalBanner: {
    marginHorizontal: 18,
    marginBottom: 10,
    backgroundColor: VEYA_COLORS.rose,
    borderRadius: 18,
    padding: 13,
    borderWidth: 2,
    borderColor: '#FCA5A5',
  },
  sosBannerTitle: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '900',
  },
  sosBannerSub: {
    color: '#FEE2E2',
    fontSize: 12,
    marginTop: 1,
  },
  sosCallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#7F1D1D',
    borderRadius: 11,
    paddingVertical: 8,
  },
  sosCallBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12.5,
  },
  sosResolveBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    paddingVertical: 8,
    alignItems: 'center',
  },
  sosResolveBtnText: {
    color: VEYA_COLORS.roseDark,
    fontWeight: '900',
    fontSize: 12.5,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 18 : 10,
    backgroundColor: 'rgba(255, 253, 248, 0.96)',
    borderTopWidth: 1,
    borderTopColor: VEYA_COLORS.borderSoft,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 16,
    gap: 3,
  },
  tabBtnActive: {
    backgroundColor: VEYA_COLORS.tealSoft,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: VEYA_COLORS.muted,
  },
  tabLabelActive: {
    color: VEYA_COLORS.tealDark,
    fontWeight: '900',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: VEYA_COLORS.rose,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 42, 57, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  vitalsCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: VEYA_COLORS.white,
    borderRadius: 26,
    padding: 20,
  },
  vitalsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  vitalsTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: VEYA_COLORS.ink,
  },
  vitalsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  vitalFieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
    marginBottom: 4,
  },
  vitalInput: {
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  vitalsSaveBtn: {
    marginTop: 18,
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 15,
    paddingVertical: 13,
    alignItems: 'center',
  },
  vitalsSaveText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 15,
  },
});
