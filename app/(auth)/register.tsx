import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { Colors, Spacing, Radius, FontSize } from '../../constants/theme';
import Logo from '../../components/Logo';

export default function RegisterScreen() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!name || !email || !password) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Atenção', 'Senha deve ter pelo menos 6 caracteres.');
      return;
    }
    setLoading(true);
    try {
      const user = await authService.register(name.trim(), email.trim(), password);
      setUser(user);
    } catch (e: any) {
      Alert.alert(
        'Erro ao criar conta',
        e.response?.data?.message || 'Verifique os dados e tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  }
  const isDisabled = !name || !email || password.length < 6;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.inner}>
        <View style={styles.header}>
          <Logo size={64} />

          <Text style={styles.title}>Criar conta</Text>

          <Text style={styles.subtitle}>
            Comece grátis — sem cartão de crédito
          </Text>

          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Já tenho conta</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Nome da empresa</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Minha Empresa"
            placeholderTextColor={Colors.text.muted}
          />

          <Text style={[styles.label, { marginTop: Spacing.md }]}>E-mail</Text>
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
            placeholder="mínimo 6 caracteres"
            placeholderTextColor={Colors.text.muted}
            secureTextEntry
          />

          <TouchableOpacity
            style={[styles.btnPrimary, isDisabled && { opacity: 0.5 }]}
            onPress={handleRegister}
            disabled={loading || isDisabled}
          >
            {loading
              ? <ActivityIndicator color={Colors.background.primary} />
              : <Text style={styles.btnPrimaryText}>Criar conta grátis</Text>
            }
          </TouchableOpacity>

          <Text style={styles.terms}>
            Ao criar uma conta você concorda com nossos termos de uso.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background.primary },
  inner: {
    padding: Spacing.xl,
    paddingTop: 40,
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: { marginBottom: Spacing.xl },
  back: { color: Colors.text.cyan, fontSize: FontSize.sm, marginBottom: Spacing.lg },
  title: { fontSize: 26, fontWeight: '600', color: Colors.text.primary },
  subtitle: { fontSize: FontSize.sm, color: Colors.text.secondary, marginTop: Spacing.xs },
  form: {},
  label: {
    fontSize: FontSize.sm,
    color: Colors.text.muted,
    marginBottom: Spacing.xs,
  },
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
    marginTop: Spacing.xl,
  },
  btnPrimaryText: { color: Colors.background.primary, fontWeight: '600', fontSize: FontSize.md },
  terms: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    textAlign: 'center',
    marginTop: Spacing.lg,
    lineHeight: 18,
  },
});