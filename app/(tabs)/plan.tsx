import { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, Linking,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { planService } from '../../services/sensorService';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { Colors, Spacing, Radius, FontSize } from '../../constants/theme';
import { PlanType } from '../../types';

const PLANS = [
  {
    type: 'FREE' as PlanType,
    name: 'Free',
    price: 'R$ 0',
    features: ['2 sensores', '7 dias de histórico', 'Alertas básicos'],
    highlight: false,
  },
  {
    type: 'BASIC' as PlanType,
    name: 'Basic',
    price: 'R$ 49/mês',
    features: ['10 sensores', '90 dias', 'Alertas inteligentes', 'Notificações'],
    highlight: true,
  },
  {
    type: 'PREMIUM' as PlanType,
    name: 'Premium',
    price: 'R$ 149/mês',
    features: ['Sensores ilimitados', '1 ano', 'Todos recursos', 'Suporte prioritário'],
    highlight: false,
  },
];

export default function PlanScreen() {
  const { logout } = useAuthStore();
  const [subscribing, setSubscribing] = useState<PlanType | null>(null);

  const { data: plan } = useQuery({
    queryKey: ['plan'],
    queryFn: planService.getSummary,
  });

  async function handleSubscribe(planType: PlanType) {
    if (planType === plan?.plan) return;

    setSubscribing(planType);
    try {
      const response = await planService.subscribe(planType);
      await Linking.openURL(response.initPoint);
    } catch (e: any) {
      Alert.alert('Erro', e.response?.data?.message || 'Erro ao iniciar assinatura.');
    } finally {
      setSubscribing(null);
    }
  }

  function handleLogout() {
    Alert.alert('Sair', 'Deseja sair da sua conta?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          await authService.logout();
          logout();
        },
      },
    ]);
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Seu plano</Text>
          <Text style={styles.subtitle}>
            Gerencie sua assinatura e limites
          </Text>
        </View>

        {plan && (
          <View style={styles.currentPlan}>
            <View style={styles.currentPlanRow}>
              <Text style={styles.currentPlanLabel}>Plano atual</Text>
              <View style={styles.planBadge}>
                <Text style={styles.planBadgeText}>{plan.plan}</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>
                  {plan.usedSensors}/{plan.maxSensors === -1 ? '∞' : plan.maxSensors}
                </Text>
                <Text style={styles.statLabel}>Sensores</Text>
              </View>

              <View style={styles.stat}>
                <Text style={styles.statValue}>{plan.dataRetentionDays}d</Text>
                <Text style={styles.statLabel}>Histórico</Text>
              </View>

              <View style={styles.stat}>
                <Text
                  style={[
                    styles.statValue,
                    { color: plan.smartAlertsEnabled ? Colors.status.normal : Colors.text.muted },
                  ]}
                >
                  {plan.smartAlertsEnabled ? 'Ativo' : 'Inativo'}
                </Text>
                <Text style={styles.statLabel}>Alertas smart</Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Escolha seu plano</Text>

          {PLANS.map((p) => {
            const isCurrent = plan?.plan === p.type;

            return (
              <View
                key={p.type}
                style={[
                  styles.planCard,
                  p.highlight && styles.planCardHighlight,
                  isCurrent && styles.planCardCurrent,
                ]}
              >
                {p.highlight && (
                  <View style={styles.recommendedBadge}>
                    <Text style={styles.recommendedText}>Mais usado</Text>
                  </View>
                )}

                <View style={styles.planHeader}>
                  <Text style={styles.planName}>{p.name}</Text>
                  <Text
                    style={[
                      styles.planPrice,
                      p.highlight && { color: Colors.text.cyan },
                      p.type === 'PREMIUM' && { color: Colors.text.orange },
                    ]}
                  >
                    {p.price}
                  </Text>
                </View>

                {p.features.map((f) => (
                  <Text key={f} style={styles.planFeature}>
                    ✓ {f}
                  </Text>
                ))}

                {!isCurrent && p.type !== 'FREE' && (
                  <TouchableOpacity
                    style={[
                      styles.btnSubscribe,
                      p.type === 'PREMIUM' && styles.btnSubscribePremium,
                    ]}
                    onPress={() => handleSubscribe(p.type)}
                    disabled={subscribing === p.type}
                  >
                    {subscribing === p.type ? (
                      <ActivityIndicator color={Colors.background.primary} />
                    ) : (
                      <Text style={styles.btnSubscribeText}>Assinar</Text>
                    )}
                  </TouchableOpacity>
                )}

                {isCurrent && (
                  <View style={styles.currentBadge}>
                    <Text style={styles.currentBadgeText}>Plano atual</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      
      <View style={styles.footer}>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Sair da conta</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background.primary },

  header: {
    padding: Spacing.lg,
    paddingTop: 56,
  },

  title: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text.primary,
  },

  subtitle: {
    fontSize: FontSize.sm,
    color: Colors.text.muted,
    marginTop: 4,
  },

  currentPlan: {
    margin: Spacing.lg,
    backgroundColor: Colors.background.card,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border.primary,
  },

  currentPlanRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },

  currentPlanLabel: {
    color: Colors.text.muted,
  },

  planBadge: {
    backgroundColor: Colors.text.cyan + '22',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 2,
  },

  planBadgeText: {
    color: Colors.text.cyan,
    fontSize: FontSize.xs,
  },

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },

  stat: { alignItems: 'center' },

  statValue: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text.cyan,
  },

  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
  },

  section: { padding: Spacing.lg },

  sectionTitle: {
    fontSize: FontSize.sm,
    color: Colors.text.muted,
    marginBottom: Spacing.sm,
  },

  planCard: {
    backgroundColor: Colors.background.card,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border.primary,
  },

  planCardHighlight: {
    borderColor: Colors.text.cyan,
  },

  planCardCurrent: {
    borderColor: Colors.status.normal,
    backgroundColor: '#0B2A1A',
  },

  recommendedBadge: {
    backgroundColor: Colors.text.cyan + '22',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    marginBottom: Spacing.sm,
  },

  recommendedText: {
    color: Colors.text.cyan,
    fontSize: FontSize.xs,
  },

  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },

  planName: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text.primary,
  },

  planPrice: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text.secondary,
  },

  planFeature: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    marginTop: 4,
  },

  btnSubscribe: {
    backgroundColor: Colors.text.cyan,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
    marginTop: Spacing.lg,
  },

  btnSubscribePremium: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.text.orange,
  },

  btnSubscribeText: {
    color: Colors.background.write,
    fontWeight: '600',
  },

  currentBadge: {
    marginTop: Spacing.md,
    alignItems: 'center',
  },

  currentBadgeText: {
    color: Colors.status.normal,
    fontSize: FontSize.xs,
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    padding: Spacing.lg,
    backgroundColor: Colors.background.primary,
    borderTopWidth: 1,
    borderTopColor: Colors.border.primary,
  },

  logoutBtn: {
    borderWidth: 1,
    borderColor: Colors.status.critical,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
  },

  logoutText: {
    color: Colors.status.critical,
    fontWeight: '600',
  },
});