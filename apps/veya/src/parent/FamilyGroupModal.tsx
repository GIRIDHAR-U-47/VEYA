import React from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';
import { CaregiverPermissions, FamilyMember, FamilyRoomState } from '@shared/types';

interface Props {
  visible: boolean;
  room: FamilyRoomState;
  onClose: () => void;
  onApprove: (caregiverId: string) => void;
  onReject: (caregiverId: string) => void;
  onUpdatePermissions: (caregiverId: string, permissions: Partial<CaregiverPermissions>) => void;
  onRemoveMember: (caregiverId: string) => void;
  onRegenerateCode: () => void;
  onSignOut: () => void;
}

export const FamilyGroupModal: React.FC<Props> = ({
  visible,
  room,
  onClose,
  onApprove,
  onReject,
  onUpdatePermissions,
  onRemoveMember,
  onRegenerateCode,
  onSignOut,
}) => {
  const members = room.members || [];
  const pending = members.filter((m) => m.status === 'pending');
  const approved = members.filter((m) => m.status === 'approved');
  const onlineIds = room.presence?.onlineCaregiverIds || [];

  const handleShareCode = async () => {
    const msg = `Join ${room.parentProfile.name}'s VEYA Family Group!\n\nOpen the VEYA app, choose "I am a Caregiver", and enter Family Group Code: ${room.roomCode}`;
    try {
      await Share.share({ message: msg });
    } catch {
      Alert.alert('Share Family Group Code', msg);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Family Care Group</Text>
              <Text style={styles.subtitle}>
                One parent, up to 4+ caregivers connected together
              </Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={VEYA_COLORS.textPrimary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
            {/* Family Group Code Card */}
            <View style={styles.codeCard}>
              <Text style={styles.codeLabel}>FAMILY GROUP CODE</Text>
              <Text style={styles.codeValue}>{room.roomCode}</Text>
              <View style={styles.codeActions}>
                <Pressable style={styles.codePrimaryBtn} onPress={handleShareCode}>
                  <Ionicons name="share-social-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.codePrimaryText}>Share with Children</Text>
                </Pressable>
                <Pressable style={styles.codeOutlineBtn} onPress={onRegenerateCode}>
                  <Ionicons name="refresh" size={15} color={VEYA_COLORS.teal} />
                  <Text style={styles.codeOutlineText}>New Code</Text>
                </Pressable>
              </View>
            </View>

            {/* Pending Join Requests */}
            <Text style={styles.sectionTitle}>
              Pending Requests ({pending.length})
            </Text>
            {pending.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No pending caregiver requests right now.</Text>
              </View>
            ) : (
              pending.map((req: FamilyMember) => (
                <View key={req.id} style={styles.requestCard}>
                  <View style={styles.memberTop}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{req.name.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.memberName}>{req.name}</Text>
                      <Text style={styles.memberMeta}>
                        {req.relation} • {req.phone} • Requested {req.requestedAt || 'recently'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.requestActions}>
                    <Pressable style={styles.approveBtn} onPress={() => onApprove(req.id)}>
                      <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                      <Text style={styles.approveText}>Approve</Text>
                    </Pressable>
                    <Pressable style={styles.declineBtn} onPress={() => onReject(req.id)}>
                      <Text style={styles.declineText}>Decline</Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}

            {/* Approved Family Caregivers */}
            <Text style={styles.sectionTitle}>
              Approved Caregivers ({approved.length})
            </Text>
            {approved.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>
                  Share code {room.roomCode} with your children so they can join.
                </Text>
              </View>
            ) : (
              approved.map((member: FamilyMember) => {
                const isOnline = onlineIds.includes(member.id);
                return (
                  <View key={member.id} style={styles.memberCard}>
                    <View style={styles.memberTop}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{member.name.charAt(0).toUpperCase()}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.nameRow}>
                          <Text style={styles.memberName}>{member.name}</Text>
                          <View style={[styles.onlinePill, isOnline && styles.onlinePillActive]}>
                            <View style={[styles.dot, isOnline && styles.dotActive]} />
                            <Text style={[styles.onlineText, isOnline && styles.onlineTextActive]}>
                              {isOnline ? 'Online' : member.relation}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.memberMeta}>
                          {member.relation} • {member.phone}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => onRemoveMember(member.id)}
                        style={styles.removeBtn}
                      >
                        <Ionicons name="trash-outline" size={16} color={VEYA_COLORS.danger} />
                      </Pressable>
                    </View>

                    <View style={styles.permRow}>
                      <Text style={styles.permLabel}>Add & Edit Medicines</Text>
                      <Switch
                        value={Boolean(member.permissions?.canAddMedicine)}
                        onValueChange={(val) =>
                          onUpdatePermissions(member.id, {
                            canAddMedicine: val,
                            canEditMedicine: val,
                            canDeleteMedicine: val,
                          })
                        }
                        trackColor={{ false: '#CBD5E1', true: VEYA_COLORS.mintBorder }}
                        thumbColor={member.permissions?.canAddMedicine ? VEYA_COLORS.teal : '#F8FAFC'}
                      />
                    </View>
                    <View style={styles.permRow}>
                      <Text style={styles.permLabel}>Send Voice Check-Ins & Nudges</Text>
                      <Switch
                        value={Boolean(member.permissions?.canSendReminders)}
                        onValueChange={(val) =>
                          onUpdatePermissions(member.id, { canSendReminders: val })
                        }
                        trackColor={{ false: '#CBD5E1', true: VEYA_COLORS.mintBorder }}
                        thumbColor={member.permissions?.canSendReminders ? VEYA_COLORS.teal : '#F8FAFC'}
                      />
                    </View>
                  </View>
                );
              })
            )}

            <Pressable style={styles.signOutBtn} onPress={onSignOut}>
              <Ionicons name="log-out-outline" size={18} color={VEYA_COLORS.danger} />
              <Text style={styles.signOutText}>Sign Out / Switch Account</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: VEYA_COLORS.cream,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 18,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: VEYA_COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: VEYA_COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: VEYA_COLORS.mintBorder,
    marginBottom: 16,
    ...VEYA_SHADOWS.card,
  },
  codeLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: VEYA_COLORS.teal,
  },
  codeValue: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 2.5,
    color: VEYA_COLORS.tealDark,
    marginVertical: 6,
  },
  codeActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  codePrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: VEYA_COLORS.teal,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  codePrimaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  codeOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: VEYA_COLORS.mintSoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: VEYA_COLORS.mintBorder,
  },
  codeOutlineText: {
    color: VEYA_COLORS.tealDark,
    fontWeight: '700',
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: VEYA_COLORS.textPrimary,
    marginBottom: 8,
    marginTop: 6,
  },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
  },
  emptyText: {
    fontSize: 13,
    color: VEYA_COLORS.textSecondary,
  },
  requestCard: {
    backgroundColor: '#FFFDF5',
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  requestActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 12,
    paddingVertical: 10,
  },
  approveText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  declineBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: VEYA_COLORS.dangerSoft,
  },
  declineText: {
    color: VEYA_COLORS.danger,
    fontWeight: '700',
    fontSize: 13,
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
  },
  memberTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: VEYA_COLORS.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: VEYA_COLORS.tealDark,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '800',
    color: VEYA_COLORS.textPrimary,
  },
  memberMeta: {
    fontSize: 12,
    color: VEYA_COLORS.textSecondary,
    marginTop: 2,
  },
  onlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  onlinePillActive: {
    backgroundColor: '#DCFCE7',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#94A3B8',
  },
  dotActive: {
    backgroundColor: '#16A34A',
  },
  onlineText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  onlineTextActive: {
    color: '#166534',
  },
  removeBtn: {
    padding: 6,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  permLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: VEYA_COLORS.textPrimary,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: VEYA_COLORS.dangerBorder,
  },
  signOutText: {
    color: VEYA_COLORS.danger,
    fontWeight: '700',
    fontSize: 14,
  },
});
