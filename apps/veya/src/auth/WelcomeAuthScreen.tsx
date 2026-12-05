import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VeyaBrandMark } from '@shared/components/VeyaBrandMark';
import { AmmaAvatar, CaregiverAvatar, CountrysideBackdrop } from '@shared/components/VeyaIllustrations';
import {
  getDefaultServerUrl,
  loginVeyaAccount,
  registerCaregiverAccount,
  registerParentAccount,
} from '@shared/syncClient';
import { VEYA_COLORS, VEYA_SHADOWS } from '@shared/theme';
import { LanguageCode, UserRole, VeyaAccount } from '@shared/types';

interface Props {
  onAuthenticated: (account: VeyaAccount, serverUrl: string) => void;
}

type AuthView = 'welcome' | 'parent' | 'caregiver' | 'parent-created';

const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
];

export const WelcomeAuthScreen: React.FC<Props> = ({ onAuthenticated }) => {
  const [view, setView] = useState<AuthView>('welcome');
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [serverUrl, setServerUrl] = useState<string>(getDefaultServerUrl);
  const [showServerConfig, setShowServerConfig] = useState(false);

  // Parent fields
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentPin, setParentPin] = useState('1234');
  const [parentLang, setParentLang] = useState<LanguageCode>('en');
  const [createdAccount, setCreatedAccount] = useState<VeyaAccount | null>(null);

  // Caregiver fields
  const [cgName, setCgName] = useState('');
  const [cgPhone, setCgPhone] = useState('');
  const [cgRelation, setCgRelation] = useState('Son');
  const [cgGroupCode, setCgGroupCode] = useState('');
  const [cgPin, setCgPin] = useState('1234');

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleParentSubmit = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        const res = await registerParentAccount(serverUrl, {
          name: parentName,
          phone: parentPhone,
          pin: parentPin,
          language: parentLang,
        });
        if (res.error || !res.user) {
          setErrorMsg(res.error || 'Could not create parent account.');
        } else {
          setCreatedAccount(res.user);
          setView('parent-created');
        }
      } else {
        const res = await loginVeyaAccount(serverUrl, {
          phone: parentPhone,
          pin: parentPin,
          role: 'parent',
        });
        if (res.error || !res.user) {
          setErrorMsg(res.error || 'Invalid parent credentials.');
        } else {
          onAuthenticated(res.user, serverUrl);
        }
      }
    } catch {
      setErrorMsg(`Cannot reach VEYA server at ${serverUrl}. Check Wi-Fi or Server URL.`);
    } finally {
      setBusy(false);
    }
  };

  const handleCaregiverSubmit = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        const res = await registerCaregiverAccount(serverUrl, {
          name: cgName,
          phone: cgPhone,
          relation: cgRelation,
          pin: cgPin,
          groupCode: cgGroupCode,
        });
        if (res.error || !res.user) {
          setErrorMsg(res.error || 'Could not submit join request.');
        } else {
          onAuthenticated(res.user, serverUrl);
        }
      } else {
        const res = await loginVeyaAccount(serverUrl, {
          phone: cgPhone,
          pin: cgPin,
          role: 'caregiver',
        });
        if (res.error || !res.user) {
          setErrorMsg(res.error || 'Invalid caregiver credentials.');
        } else {
          onAuthenticated(res.user, serverUrl);
        }
      }
    } catch {
      setErrorMsg(`Cannot reach VEYA server at ${serverUrl}. Check Wi-Fi or Server URL.`);
    } finally {
      setBusy(false);
    }
  };

  const handleQuickDemo = async (role: UserRole, phone: string, fallbackName: string) => {
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await loginVeyaAccount(serverUrl, { phone, pin: '1234', role });
      if (res.user) {
        onAuthenticated(res.user, serverUrl);
      } else {
        setErrorMsg(res.error || `Could not sign into demo as ${fallbackName}.`);
      }
    } catch {
      setErrorMsg(`Cannot reach VEYA server at ${serverUrl}. Make sure backend is running.`);
    } finally {
      setBusy(false);
    }
  };

  const handleShareCode = async (code: string, name: string) => {
    const msg = `Join ${name}'s VEYA Family Care Group!\n\nDownload VEYA, tap "I am a Caregiver", and enter Family Group Code: ${code}`;
    try {
      await Share.share({ message: msg });
    } catch {
      Alert.alert('Share Family Group Code', msg);
    }
  };

  return (
    <View style={styles.root}>
      <CountrysideBackdrop />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Header Brand */}
          <View style={styles.brandHeader}>
            <View style={styles.brandRow}>
              <VeyaBrandMark size={38} />
              <Text style={styles.brandName}>VEYA</Text>
            </View>
            <Pressable
              style={styles.serverToggleBtn}
              onPress={() => setShowServerConfig((v) => !v)}
            >
              <Ionicons name="server-outline" size={14} color={VEYA_COLORS.teal} />
              <Text style={styles.serverToggleText}>Server</Text>
            </Pressable>
          </View>

          {showServerConfig && (
            <View style={styles.serverCard}>
              <Text style={styles.inputLabel}>VEYA Sync Server URL</Text>
              <TextInput
                style={styles.input}
                value={serverUrl}
                onChangeText={setServerUrl}
                autoCapitalize="none"
                placeholder="http://localhost:3000"
              />
            </View>
          )}

          {view === 'welcome' && (
            <>
              <View style={styles.heroBlock}>
                <View style={styles.heroPill}>
                  <Text style={styles.heroPillText}>One App • Whole Family Connected</Text>
                </View>
                <Text style={styles.heroTitle}>
                  Caring for <Text style={styles.heroTitleAccent}>Amma & Appa</Text>, together.
                </Text>
                <Text style={styles.heroSubtitle}>
                  Voice-first medicine reminders for parents, and real-time adherence & SOS alerts for all children in one family group.
                </Text>
              </View>

              {/* Role Selection Cards */}
              <Pressable
                style={({ pressed }) => [styles.roleCard, styles.parentRoleCard, pressed && styles.pressed]}
                onPress={() => {
                  setErrorMsg(null);
                  setMode('register');
                  setView('parent');
                }}
              >
                <AmmaAvatar size={58} />
                <View style={styles.roleCardBody}>
                  <Text style={styles.roleCardTitle}>I am a Parent</Text>
                  <Text style={styles.roleCardDesc}>
                    Create your account, get a unique Family Group Code, and talk to VEYA in your language.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={22} color={VEYA_COLORS.teal} />
              </Pressable>

              <Pressable
                style={({ pressed }) => [styles.roleCard, styles.caregiverRoleCard, pressed && styles.pressed]}
                onPress={() => {
                  setErrorMsg(null);
                  setMode('register');
                  setView('caregiver');
                }}
              >
                <CaregiverAvatar size={58} />
                <View style={styles.roleCardBody}>
                  <Text style={styles.roleCardTitle}>I am a Caregiver (Child)</Text>
                  <Text style={styles.roleCardDesc}>
                    Enter your Parent&apos;s Family Group Code to request access and care together with siblings.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={22} color={VEYA_COLORS.teal} />
              </Pressable>

              {errorMsg && (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={16} color={VEYA_COLORS.danger} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              {/* Quick Demo Entry */}
              <View style={styles.demoCard}>
                <Text style={styles.demoTitle}>Instant Demo (Room VEYA-101)</Text>
                <Text style={styles.demoSub}>
                  Test 1 parent + 4 children (3 approved, 1 pending approval) right away:
                </Text>
                <View style={styles.demoBtnGrid}>
                  <Pressable
                    style={styles.demoBtnPrimary}
                    onPress={() => handleQuickDemo('parent', '+91 98401 11122', 'Kalyani Amma')}
                    disabled={busy}
                  >
                    <Text style={styles.demoBtnPrimaryText}>Enter as Amma (Parent)</Text>
                  </Pressable>
                  <Pressable
                    style={styles.demoBtnSecondary}
                    onPress={() => handleQuickDemo('caregiver', '+91 98401 23456', 'Karthik')}
                    disabled={busy}
                  >
                    <Text style={styles.demoBtnSecondaryText}>Karthik (Son)</Text>
                  </Pressable>
                  <Pressable
                    style={styles.demoBtnSecondary}
                    onPress={() => handleQuickDemo('caregiver', '+91 98401 23457', 'Priya')}
                    disabled={busy}
                  >
                    <Text style={styles.demoBtnSecondaryText}>Priya (Daughter)</Text>
                  </Pressable>
                  <Pressable
                    style={styles.demoBtnOutline}
                    onPress={() => handleQuickDemo('caregiver', '+91 98401 23459', 'Divya')}
                    disabled={busy}
                  >
                    <Text style={styles.demoBtnOutlineText}>Divya (Pending)</Text>
                  </Pressable>
                </View>
                {busy && <ActivityIndicator color={VEYA_COLORS.teal} style={{ marginTop: 10 }} />}
              </View>
            </>
          )}

          {view === 'parent' && (
            <View style={styles.formCard}>
              <Pressable style={styles.backLink} onPress={() => setView('welcome')}>
                <Ionicons name="arrow-back" size={18} color={VEYA_COLORS.teal} />
                <Text style={styles.backLinkText}>Back to Role Selection</Text>
              </Pressable>

              <Text style={styles.formTitle}>Parent Account</Text>
              <Text style={styles.formSubtitle}>
                {mode === 'register'
                  ? 'Create your account to generate a unique Family Group Code for your children.'
                  : 'Sign in with your registered phone number and PIN.'}
              </Text>

              <View style={styles.segmentRow}>
                <Pressable
                  style={[styles.segmentBtn, mode === 'register' && styles.segmentBtnActive]}
                  onPress={() => {
                    setMode('register');
                    setErrorMsg(null);
                  }}
                >
                  <Text style={[styles.segmentText, mode === 'register' && styles.segmentTextActive]}>
                    Create Account
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.segmentBtn, mode === 'login' && styles.segmentBtnActive]}
                  onPress={() => {
                    setMode('login');
                    setErrorMsg(null);
                  }}
                >
                  <Text style={[styles.segmentText, mode === 'login' && styles.segmentTextActive]}>
                    Sign In
                  </Text>
                </Pressable>
              </View>

              {mode === 'register' && (
                <>
                  <Text style={styles.inputLabel}>Your Name</Text>
                  <TextInput
                    style={styles.input}
                    value={parentName}
                    onChangeText={setParentName}
                    placeholder="e.g. Kalyani Amma"
                  />
                </>
              )}

              <Text style={styles.inputLabel}>Phone Number</Text>
              <TextInput
                style={styles.input}
                value={parentPhone}
                onChangeText={setParentPhone}
                keyboardType="phone-pad"
                placeholder="e.g. +91 98401 11122"
              />

              <Text style={styles.inputLabel}>4-Digit PIN</Text>
              <TextInput
                style={styles.input}
                value={parentPin}
                onChangeText={setParentPin}
                keyboardType="number-pad"
                maxLength={6}
                secureTextEntry
                placeholder="1234"
              />

              {mode === 'register' && (
                <>
                  <Text style={styles.inputLabel}>Preferred Voice Language</Text>
                  <View style={styles.chipRow}>
                    {LANGUAGES.map((l) => (
                      <Pressable
                        key={l.code}
                        style={[styles.chip, parentLang === l.code && styles.chipActive]}
                        onPress={() => setParentLang(l.code)}
                      >
                        <Text style={[styles.chipText, parentLang === l.code && styles.chipTextActive]}>
                          {l.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              )}

              {errorMsg && (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={16} color={VEYA_COLORS.danger} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <Pressable
                style={styles.primaryBtn}
                onPress={handleParentSubmit}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {mode === 'register' ? 'Create Account & Generate Code' : 'Sign In as Parent'}
                  </Text>
                )}
              </Pressable>
            </View>
          )}

          {view === 'parent-created' && createdAccount && (
            <View style={styles.formCard}>
              <View style={styles.successBadge}>
                <Ionicons name="checkmark-circle" size={44} color={VEYA_COLORS.teal} />
              </View>
              <Text style={[styles.formTitle, { textAlign: 'center' }]}>Family Group Ready!</Text>
              <Text style={[styles.formSubtitle, { textAlign: 'center' }]}>
                Share this unique code with your four children so they can request to join your care group:
              </Text>

              <View style={styles.codeBox}>
                <Text style={styles.codeLabel}>YOUR FAMILY GROUP CODE</Text>
                <Text style={styles.codeValue}>{createdAccount.roomCode}</Text>
              </View>

              <Pressable
                style={styles.secondaryActionBtn}
                onPress={() => handleShareCode(createdAccount.roomCode, createdAccount.name)}
              >
                <Ionicons name="share-social-outline" size={18} color={VEYA_COLORS.teal} />
                <Text style={styles.secondaryActionText}>Share Code with Children</Text>
              </Pressable>

              <Pressable
                style={styles.primaryBtn}
                onPress={() => onAuthenticated(createdAccount, serverUrl)}
              >
                <Text style={styles.primaryBtnText}>Enter VEYA Parent Home</Text>
              </Pressable>
            </View>
          )}

          {view === 'caregiver' && (
            <View style={styles.formCard}>
              <Pressable style={styles.backLink} onPress={() => setView('welcome')}>
                <Ionicons name="arrow-back" size={18} color={VEYA_COLORS.teal} />
                <Text style={styles.backLinkText}>Back to Role Selection</Text>
              </Pressable>

              <Text style={styles.formTitle}>Caregiver Access</Text>
              <Text style={styles.formSubtitle}>
                {mode === 'register'
                  ? 'Enter the Family Group Code shared by your parent to request access.'
                  : 'Sign in with your phone number and PIN.'}
              </Text>

              <View style={styles.segmentRow}>
                <Pressable
                  style={[styles.segmentBtn, mode === 'register' && styles.segmentBtnActive]}
                  onPress={() => {
                    setMode('register');
                    setErrorMsg(null);
                  }}
                >
                  <Text style={[styles.segmentText, mode === 'register' && styles.segmentTextActive]}>
                    Join with Code
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.segmentBtn, mode === 'login' && styles.segmentBtnActive]}
                  onPress={() => {
                    setMode('login');
                    setErrorMsg(null);
                  }}
                >
                  <Text style={[styles.segmentText, mode === 'login' && styles.segmentTextActive]}>
                    Sign In
                  </Text>
                </Pressable>
              </View>

              {mode === 'register' && (
                <>
                  <Text style={styles.inputLabel}>Family Group Code</Text>
                  <TextInput
                    style={[styles.input, styles.codeInput]}
                    value={cgGroupCode}
                    onChangeText={(t) => setCgGroupCode(t.toUpperCase())}
                    autoCapitalize="characters"
                    placeholder="e.g. VEYA-101"
                  />

                  <Text style={styles.inputLabel}>Your Name</Text>
                  <TextInput
                    style={styles.input}
                    value={cgName}
                    onChangeText={setCgName}
                    placeholder="e.g. Meera"
                  />

                  <Text style={styles.inputLabel}>Relation to Parent</Text>
                  <View style={styles.chipRow}>
                    {['Son', 'Daughter', 'Spouse', 'Caregiver'].map((rel) => (
                      <Pressable
                        key={rel}
                        style={[styles.chip, cgRelation === rel && styles.chipActive]}
                        onPress={() => setCgRelation(rel)}
                      >
                        <Text style={[styles.chipText, cgRelation === rel && styles.chipTextActive]}>
                          {rel}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              )}

              <Text style={styles.inputLabel}>Phone Number</Text>
              <TextInput
                style={styles.input}
                value={cgPhone}
                onChangeText={setCgPhone}
                keyboardType="phone-pad"
                placeholder="e.g. +91 98401 55566"
              />

              <Text style={styles.inputLabel}>4-Digit PIN</Text>
              <TextInput
                style={styles.input}
                value={cgPin}
                onChangeText={setCgPin}
                keyboardType="number-pad"
                maxLength={6}
                secureTextEntry
                placeholder="1234"
              />

              {errorMsg && (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={16} color={VEYA_COLORS.danger} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <Pressable
                style={styles.primaryBtn}
                onPress={handleCaregiverSubmit}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {mode === 'register' ? 'Request Family Access' : 'Sign In as Caregiver'}
                  </Text>
                )}
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 52,
    paddingBottom: 60,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: VEYA_COLORS.tealDark,
  },
  serverToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  serverToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: VEYA_COLORS.teal,
  },
  serverCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
  },
  heroBlock: {
    alignItems: 'center',
    marginBottom: 20,
  },
  heroPill: {
    backgroundColor: '#E8F3EE',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: VEYA_COLORS.mintBorder,
  },
  heroPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: VEYA_COLORS.teal,
  },
  heroTitle: {
    fontSize: 27,
    fontWeight: '800',
    color: VEYA_COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: 34,
  },
  heroTitleAccent: {
    color: VEYA_COLORS.teal,
  },
  heroSubtitle: {
    fontSize: 14,
    color: VEYA_COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
    paddingHorizontal: 10,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    ...VEYA_SHADOWS.card,
  },
  parentRoleCard: {
    borderColor: VEYA_COLORS.mintBorder,
    backgroundColor: '#F6FBF8',
  },
  caregiverRoleCard: {
    borderColor: VEYA_COLORS.borderSoft,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  roleCardBody: {
    flex: 1,
  },
  roleCardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: VEYA_COLORS.textPrimary,
  },
  roleCardDesc: {
    fontSize: 13,
    color: VEYA_COLORS.textSecondary,
    marginTop: 3,
    lineHeight: 18,
  },
  demoCard: {
    marginTop: 8,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
  },
  demoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: VEYA_COLORS.tealDark,
  },
  demoSub: {
    fontSize: 12,
    color: VEYA_COLORS.textSecondary,
    marginTop: 3,
    marginBottom: 12,
  },
  demoBtnGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  demoBtnPrimary: {
    width: '100%',
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  demoBtnPrimaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  demoBtnSecondary: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: VEYA_COLORS.mintSoft,
    borderWidth: 1,
    borderColor: VEYA_COLORS.mintBorder,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  demoBtnSecondaryText: {
    color: VEYA_COLORS.tealDark,
    fontWeight: '700',
    fontSize: 12,
  },
  demoBtnOutline: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: '#FFF8EB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  demoBtnOutlineText: {
    color: '#92400E',
    fontWeight: '700',
    fontSize: 12,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
    ...VEYA_SHADOWS.card,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  backLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: VEYA_COLORS.teal,
  },
  formTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: VEYA_COLORS.textPrimary,
  },
  formSubtitle: {
    fontSize: 13,
    color: VEYA_COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 19,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: VEYA_COLORS.cream,
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    ...VEYA_SHADOWS.soft,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: VEYA_COLORS.textSecondary,
  },
  segmentTextActive: {
    color: VEYA_COLORS.tealDark,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: VEYA_COLORS.textSecondary,
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
    backgroundColor: '#FBFDFC',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: VEYA_COLORS.textPrimary,
  },
  codeInput: {
    fontWeight: '800',
    letterSpacing: 1.5,
    fontSize: 17,
    color: VEYA_COLORS.tealDark,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: VEYA_COLORS.borderSoft,
    backgroundColor: '#FFFFFF',
  },
  chipActive: {
    backgroundColor: VEYA_COLORS.teal,
    borderColor: VEYA_COLORS.teal,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
    color: VEYA_COLORS.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: VEYA_COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: VEYA_COLORS.dangerBorder,
    borderRadius: 12,
    padding: 10,
    marginTop: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: VEYA_COLORS.danger,
  },
  primaryBtn: {
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 18,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  successBadge: {
    alignItems: 'center',
    marginBottom: 8,
  },
  codeBox: {
    backgroundColor: VEYA_COLORS.mintSoft,
    borderWidth: 1.5,
    borderColor: VEYA_COLORS.mintBorder,
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    marginVertical: 10,
  },
  codeLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: VEYA_COLORS.teal,
  },
  codeValue: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 3,
    color: VEYA_COLORS.tealDark,
    marginTop: 6,
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: VEYA_COLORS.teal,
    borderRadius: 14,
    paddingVertical: 12,
    marginTop: 6,
  },
  secondaryActionText: {
    color: VEYA_COLORS.teal,
    fontSize: 14,
    fontWeight: '700',
  },
});
