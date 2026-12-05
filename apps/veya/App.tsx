import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { VeyaBrandMark } from '@shared/components/VeyaBrandMark';
import {
  loadSessionAccount,
  saveSessionAccount,
  useVeyaSyncRoom,
} from '@shared/syncClient';
import { VEYA_COLORS } from '@shared/theme';
import { CaregiverPermissions, VeyaAccount } from '@shared/types';
import { WelcomeAuthScreen } from './src/auth/WelcomeAuthScreen';
import { PendingApprovalScreen } from './src/auth/PendingApprovalScreen';
import { ParentAppShell } from './src/parent/ParentAppShell';
import { CaregiverAppShell } from './src/caregiver/CaregiverAppShell';

const DEFAULT_PERMS: CaregiverPermissions = {
  canAddMedicine: true,
  canEditMedicine: true,
  canDeleteMedicine: true,
  canSendReminders: true,
  canViewAlerts: true,
};

function CaregiverGate({
  account,
  initialServerUrl,
  onSignOut,
}: {
  account: VeyaAccount;
  initialServerUrl?: string;
  onSignOut: () => void;
}) {
  const sync = useVeyaSyncRoom('caregiver', account.roomCode, account.id, account.name);

  useEffect(() => {
    if (initialServerUrl && initialServerUrl !== sync.serverUrl) {
      sync.setServerUrl(initialServerUrl);
    }
  }, [initialServerUrl, sync]);

  if (sync.loading && !sync.room) {
    return (
      <View style={styles.splash}>
        <VeyaBrandMark size={40} />
        <ActivityIndicator size="large" color={VEYA_COLORS.teal} style={{ marginTop: 20 }} />
        <Text style={styles.splashText}>Connecting to Family Group {account.roomCode}...</Text>
      </View>
    );
  }

  const membership = (sync.room?.members || []).find((m) => m.id === account.id) || null;
  const isApproved = membership ? membership.status === 'approved' : false;

  if (!isApproved) {
    return (
      <PendingApprovalScreen
        account={account}
        room={sync.room}
        membership={membership}
        onRefresh={sync.refreshNow}
        onSignOut={onSignOut}
      />
    );
  }

  return (
    <CaregiverAppShell
      account={account}
      permissions={membership?.permissions || DEFAULT_PERMS}
      room={sync.room}
      loading={sync.loading}
      status={sync.status}
      error={sync.error}
      roomCode={sync.roomCode}
      serverUrl={sync.serverUrl}
      setRoomCode={sync.setRoomCode}
      setServerUrl={sync.setServerUrl}
      sendAction={sync.sendAction}
      fetchWhatsappSummary={sync.fetchWhatsappSummary}
      refreshNow={sync.refreshNow}
      onSignOut={onSignOut}
    />
  );
}

export default function App() {
  const [account, setAccount] = useState<VeyaAccount | null>(null);
  const [serverOverride, setServerOverride] = useState<string | undefined>(undefined);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    (async () => {
      const saved = await loadSessionAccount();
      setAccount(saved);
      setBooting(false);
    })();
  }, []);

  const handleAuthenticated = async (nextAccount: VeyaAccount, serverUrl: string) => {
    setServerOverride(serverUrl);
    setAccount(nextAccount);
    await saveSessionAccount(nextAccount);
  };

  const handleSignOut = async () => {
    setAccount(null);
    await saveSessionAccount(null);
  };

  if (booting) {
    return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <View style={styles.splash}>
          <VeyaBrandMark size={42} />
          <ActivityIndicator size="large" color={VEYA_COLORS.teal} style={{ marginTop: 20 }} />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {!account ? (
        <WelcomeAuthScreen onAuthenticated={handleAuthenticated} />
      ) : account.role === 'parent' ? (
        <ParentAppShell account={account} onSignOut={handleSignOut} />
      ) : (
        <CaregiverGate
          account={account}
          initialServerUrl={serverOverride}
          onSignOut={handleSignOut}
        />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  splashText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '700',
    color: VEYA_COLORS.tealDark,
  },
});
