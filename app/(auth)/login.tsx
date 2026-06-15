import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { Colors, Spacing, Radius, FontSize } from '../../constants/theme';
import Logo from '../../components/Logo';

export default function LoginScreen() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email || !password) {
      Alert.alert('Atenção', 'Preencha e-mail e senha.');
      return;
    }
    setLoading(true);
    try {
      const user = await authService.login(email.trim(), password);
      setUser(user);
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Erro', e.response?.data?.message || 'Credenciais inválidas.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <View style={styles.header}>
          <Logo size={72} />
          <Text style={styles.logo}>IoT Monitor</Text>
          <Text style={styles.subtitle}>
            Monitoramento inteligente de sensores
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>E-mail</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="empresa@email.com"
            placeholderTextColor={Colors.text.muted}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={[styles.label, { marginTop: Spacing.md }]}>Senha</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor={Colors.text.muted}
            secureTextEntry
          />

          <TouchableOpacity
            style={styles.btnPrimary}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={Colors.background.primary} />
              : <Text style={styles.btnPrimaryText}>Entrar</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnOutline}
            onPress={() => router.push('/(auth)/register')}
          >
            <Text style={styles.btnOutlineText}>Criar conta</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background.primary },
  inner: { flex: 1, justifyContent: 'center', padding: Spacing.xl },
  header: { alignItems: 'center', marginBottom: Spacing.xxl },
  logo: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.text.primary,
    marginTop: Spacing.md,
  },
  subtitle: { fontSize: FontSize.sm, color: Colors.text.secondary, marginTop: Spacing.xs },
  form: {},
  label: { fontSize: FontSize.sm, color: Colors.text.secondary, marginBottom: Spacing.xs },
  input: {
    backgroundColor: Colors.background.input,
    borderWidth: 1,
    borderColor: Colors.border.primary,
    borderRadius: Radius.md,
    padding: Spacing.md,
    color: Colors.text.primary,
    fontSize: FontSize.md,
  },
  btnPrimary: {
    backgroundColor: Colors.text.cyan,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  btnPrimaryText: { color: Colors.background.primary, fontWeight: '600', fontSize: FontSize.md },
  btnOutline: {
    borderWidth: 1,
    borderColor: Colors.border.primary,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  btnOutlineText: { color: Colors.text.secondary, fontSize: FontSize.md },
});