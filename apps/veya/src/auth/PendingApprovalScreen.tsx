import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VeyaBrandMark } from '@shared/components/VeyaBrandMark';
import { CountrysideBackdrop } from '@shared/components/VeyaIllustrations';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';
import { FamilyMember, FamilyRoomState, VeyaAccount } from '@shared/types';

interface Props {
  account: VeyaAccount;
  room: FamilyRoomState | null;
  membership: FamilyMember | null;
  onRefresh: () => void;
  onSignOut: () => void;
}

export const PendingApprovalScreen: React.FC<Props> = ({
  account,
  room,
  membership,
  onRefresh,
  onSignOut,
}) => {
  const isRejected = membership?.status === 'rejected';
  const parentName = room?.parentProfile?.name || 'your parent';

  return (
    <View style={styles.root}>
      <CountrysideBackdrop />
      <View style={styles.container}>
        <View style={styles.brandRow}>
          <VeyaBrandMark size={36} />
          <Text style={styles.brandName}>VEYA</Text>
        </View>

        <View style={styles.card}>
          <View style={[styles.iconCircle, isRejected && styles.iconCircleDanger]}>
            <Ionicons
              name={isRejected ? 'close-circle-outline' : 'hourglass-outline'}
              size={38}
              color={isRejected ? VEYA_COLORS.danger : VEYA_COLORS.teal}
            />
          </View>

          <Text style={styles.title}>
            {isRejected ? 'Access Request Declined' : 'Waiting for Parent Approval'}
          </Text>

          <Text style={styles.subtitle}>
            {isRejected
              ? `${parentName} declined the join request for ${account.name}. Please contact your parent or try a different Family Group Code.`
              : `We sent your request as ${account.name} (${account.relation || 'Family'}) to ${parentName} in Family Group ${account.roomCode}.`}
          </Text>

          <View style={styles.codeBadge}>
            <Text style={styles.codeLabel}>FAMILY GROUP CODE</Text>
            <Text style={styles.codeValue}>{account.roomCode}</Text>
          </View>

          {!isRejected && (
            <Text style={styles.liveNote}>
              Once {parentName} taps Approve in their VEYA app, your Caregiver Dashboard will unlock automatically in real time.
            </Text>
          )}

          <Pressable style={styles.primaryBtn} onPress={onRefresh}>
            <Ionicons name="refresh" size={16} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Check Approval Status</Text>
          </Pressable>

          <Pressable style={styles.secondaryBtn} onPress={onSignOut}>
            <Text style={styles.secondaryBtnText}>Sign Out / Switch Account</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 60,
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 24,
  },
  brandName: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: VEYA_COLORS.tealDark,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
    ...VEYA_SHADOWS.card,
  },
  iconCircle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: VEYA_COLORS.mintSoft,
    borderWidth: 1.5,
    borderColor: VEYA_COLORS.mintBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  iconCircleDanger: {
    backgroundColor: VEYA_COLORS.dangerSoft,
    borderColor: VEYA_COLORS.dangerBorder,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: VEYA_COLORS.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: VEYA_COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  codeBadge: {
    backgroundColor: VEYA_COLORS.cream,
    borderRadius: 16,
    paddingHorizontal: 22,
    paddingVertical: 12,
    marginTop: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
  },
  codeLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: VEYA_COLORS.textMuted,
  },
  codeValue: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 2.2,
    color: VEYA_COLORS.tealDark,
    marginTop: 2,
  },
  liveNote: {
    fontSize: 12,
    color: VEYA_COLORS.teal,
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 18,
    fontWeight: '600',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 20,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  secondaryBtn: {
    width: '100%',
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  secondaryBtnText: {
    color: VEYA_COLORS.textSecondary,
    fontWeight: '700',
    fontSize: 13,
  },
});
