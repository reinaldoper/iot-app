# IoT App

Aplicativo mobile (Expo / React Native) para monitoramento de sensores IoT em tempo real — dashboard de sensores, alertas, leituras históricas e gerenciamento de plano/assinatura.

## Principais funcionalidades

- **Autenticação** — login e cadastro de conta (`app/(auth)`), com sessão persistida via `expo-secure-store` e proteção de rotas (`RouteGuard` em `app/_layout.tsx`).
- **Dashboard** — visão geral dos sensores cadastrados, valor mais recente, status (normal / alerta / offline) e contagem de alertas.
- **Sensores** — listagem, criação (com tipo, unidade, localização e thresholds min/max), exclusão e regeneração de API key (`app/(tabs)/sensors.tsx`).
- **Detalhe do sensor** — histórico de leituras em gráfico (`react-native-gifted-charts`), valor em tempo real e alertas do sensor (`app/sensor/[id].tsx`).
- **Alertas** — listagem de alertas recentes/não confirmados e confirmação (`app/(tabs)/alerts.tsx`).
- **Plano/assinatura** — exibição do plano atual (Free/Basic/Premium), limites de uso e fluxo de assinatura via Mercado Pago (`app/(tabs)/plan.tsx`).
- **Tempo real** — atualização de leituras e alertas via WebSocket/STOMP (`hooks/useWebSocket.ts`).

## Stack

- [Expo](https://expo.dev) (~54) + [Expo Router](https://docs.expo.dev/router/introduction) (file-based routing)
- React Native 0.81 / React 19
- [Zustand](https://github.com/pmndrs/zustand) — estado de autenticação
- [TanStack Query](https://tanstack.com/query) — cache e sincronização de dados da API
- [Axios](https://axios-http.com) — cliente HTTP com interceptors de token
- [@stomp/stompjs](https://github.com/stomp-js/stompjs) — WebSocket/STOMP para dados em tempo real
- `react-native-gifted-charts` — gráficos de leitura dos sensores
- `expo-secure-store` — armazenamento seguro do token/usuário

## Estrutura do projeto

```
app/
  (auth)/         # login e cadastro
  (tabs)/         # dashboard, sensores, alertas, plano
  sensor/[id]/    # detalhe de um sensor
  _layout.tsx     # providers globais + guarda de rotas
services/
  api.ts          # instância axios + URLs (API/WS)
  authService.ts  # login, registro, sessão
  sensorService.ts# sensores, leituras, alertas, plano
store/
  authStore.ts    # estado global de autenticação (zustand)
hooks/
  useWebSocket.ts # conexão STOMP para leituras/alertas em tempo real
types/            # tipos compartilhados (Sensor, Alert, Plan, etc.)
```

## Configuração

O app lê a URL da API e do WebSocket de variáveis de ambiente (via `app.config.js`). Crie um arquivo `.env` na raiz com:

```bash
EXPO_PUBLIC_API_URL=http://<host>:8080
EXPO_PUBLIC_WS_URL=ws://<host>:8080/ws
EXPO_PUBLIC_APP_ENV=development
```

## Como executar

1. Instalar dependências

   ```bash
   npm install
   ```

2. Iniciar o app

   ```bash
   npx expo start
   ```

No output, escolha abrir em:

- [Development build](https://docs.expo.dev/develop/development-builds/introduction/)
- Emulador Android / Simulador iOS
- [Expo Go](https://expo.dev/go)
- Web (`npm run web`)

## Outros comandos

```bash
npm run android   # abrir no emulador/dispositivo Android
npm run ios       # abrir no simulador iOS
npm run web       # abrir no navegador
npm run lint      # executar o eslint
```

## Backend

Este app consome uma API REST + WebSocket (Spring/STOMP) que expõe endpoints sob `/api/auth`, `/api/sensors`, `/api/readings`, `/api/alerts`, `/api/plan` e `/api/subscriptions`, além de tópicos STOMP `/topic/tenant/{tenantId}/...` para dados em tempo real.
