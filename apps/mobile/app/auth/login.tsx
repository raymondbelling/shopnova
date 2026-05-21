import { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet,
  KeyboardAvoidingView, Platform, Alert, ScrollView,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '../../src/stores/auth.store';
import { tokenStore } from '../../src/lib/tokenStore';
import { registerPushToken } from '../../src/lib/pushNotifications';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';

async function post<T>(path: string, body: object): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? 'Request failed');
  return json.data ?? json;
}

export default function LoginScreen() {
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown(c => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  async function handleEmailSubmit() {
    if (!email.trim()) return;
    setLoading(true);
    try {
      await post('/api/v1/auth/request-otp', { email: email.trim().toLowerCase() });
      setStep('otp');
      setCountdown(300);
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  }

  function handleOtpChange(value: string, index: number) {
    const digit = value.replace(/\D/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
    if (newOtp.every(d => d !== '')) {
      handleOtpSubmit(newOtp.join(''));
    }
  }

  function handleOtpKeyPress(key: string, index: number) {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  async function handleOtpSubmit(code?: string) {
    const otpCode = code ?? otp.join('');
    if (otpCode.length < 6) return;
    setLoading(true);
    try {
      const data = await post<{ accessToken: string; refreshToken: string; user: { role: string; id: string; name: string; email: string; avatarUrl: string | null } }>(
        '/api/v1/auth/verify-otp', { email, otp: otpCode }
      );
      useAuthStore.getState().setAuth(data.user as Parameters<typeof useAuthStore.getState>['user'], data.accessToken);
      await tokenStore.saveRefresh(data.refreshToken);
      await registerPushToken().catch(() => {});

      const roleRoutes: Record<string, string> = {
        VENDOR: '/(vendor)', DELIVERY: '/(delivery)',
        CUSTOMER: '/(customer)', SUPER_ADMIN: '/(customer)',
      };
      router.replace((roleRoutes[data.user.role] ?? '/(customer)') as Parameters<typeof router.replace>[0]);
    } catch (e: unknown) {
      Alert.alert('Invalid OTP', e instanceof Error ? e.message : 'Please try again');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    if (countdown > 0) return;
    setLoading(true);
    try {
      await post('/api/v1/auth/request-otp', { email });
      setCountdown(300);
      setOtp(['', '', '', '', '', '']);
    } catch { /**/ } finally { setLoading(false); }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Logo */}
        <View style={styles.logo}>
          <Text style={styles.logoShop}>Shop</Text>
          <Text style={styles.logoBrand}>Nova</Text>
        </View>

        {step === 'email' ? (
          <View style={styles.card}>
            <Text style={styles.title}>Sign In</Text>
            <Text style={styles.subtitle}>Enter your email to receive a one-time code</Text>

            <TextInput
              style={styles.input}
              placeholder="your@email.com"
              placeholderTextColor="#9CA3AF"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="done"
              onSubmitEditing={handleEmailSubmit}
            />

            <Pressable
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={handleEmailSubmit}
              disabled={loading || !email.trim()}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Send Code</Text>}
            </Pressable>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.title}>Enter Code</Text>
            <Text style={styles.subtitle}>We sent a 6-digit code to {email}</Text>

            <View style={styles.otpRow}>
              {otp.map((digit, i) => (
                <TextInput
                  key={i}
                  ref={el => { inputRefs.current[i] = el; }}
                  style={[styles.otpInput, digit ? styles.otpInputFilled : {}]}
                  value={digit}
                  onChangeText={v => handleOtpChange(v, i)}
                  onKeyPress={({ nativeEvent }) => handleOtpKeyPress(nativeEvent.key, i)}
                  keyboardType="number-pad"
                  maxLength={1}
                  textAlign="center"
                  selectTextOnFocus
                />
              ))}
            </View>

            {loading && <ActivityIndicator color="#E94560" style={{ marginVertical: 16 }} />}

            <Pressable onPress={resendOtp} disabled={countdown > 0 || loading}>
              <Text style={[styles.resendText, countdown > 0 && styles.resendDisabled]}>
                {countdown > 0
                  ? `Resend in ${Math.floor(countdown / 60)}:${String(countdown % 60).padStart(2, '0')}`
                  : 'Resend Code'}
              </Text>
            </Pressable>

            <Pressable style={styles.backBtn} onPress={() => { setStep('email'); setOtp(['', '', '', '', '', '']); }}>
              <Text style={styles.backBtnText}>← Change Email</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1A1A2E' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logo: { flexDirection: 'row', justifyContent: 'center', marginBottom: 40 },
  logoShop: { fontSize: 36, fontWeight: '800', color: '#ffffff' },
  logoBrand: { fontSize: 36, fontWeight: '800', color: '#E94560' },
  card: { backgroundColor: '#ffffff', borderRadius: 20, padding: 24 },
  title: { fontSize: 22, fontWeight: '700', color: '#111827', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#6B7280', marginBottom: 20, lineHeight: 20 },
  input: {
    borderWidth: 1.5, borderColor: '#D1D5DB', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, color: '#111827',
    marginBottom: 16,
  },
  btn: {
    backgroundColor: '#E94560', borderRadius: 12, paddingVertical: 14,
    alignItems: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  otpRow: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: 24 },
  otpInput: {
    width: 44, height: 52, borderWidth: 2, borderColor: '#D1D5DB', borderRadius: 10,
    fontSize: 22, fontWeight: '700', color: '#111827', backgroundColor: '#F9FAFB',
  },
  otpInputFilled: { borderColor: '#E94560', backgroundColor: '#FFF1F3' },
  resendText: { textAlign: 'center', color: '#E94560', fontSize: 14, fontWeight: '600', marginBottom: 16 },
  resendDisabled: { color: '#9CA3AF' },
  backBtn: { alignItems: 'center', paddingVertical: 8 },
  backBtnText: { color: '#6B7280', fontSize: 14 },
});
