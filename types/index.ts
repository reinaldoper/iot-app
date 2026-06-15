export type PlanType = 'FREE' | 'BASIC' | 'PREMIUM';

export type SensorType =
  | 'TEMPERATURE'
  | 'HUMIDITY'
  | 'PRESSURE'
  | 'FLOW'
  | 'VOLTAGE'
  | 'CURRENT'
  | 'CO2'
  | 'GENERIC';

export type AlertSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

export interface Tenant {
  id: number;
  name: string;
  email: string;
  plan: PlanType;
  planExpiresAt?: string;
}

export interface Sensor {
  id: number;
  name: string;
  location: string;
  type: SensorType;
  unit: string;
  apiKeyPrefix: string;
  thresholdMin?: number;
  thresholdMax?: number;
  anomalyStdMultiplier: number;
  isActive: boolean;
  createdAt: string;
}

export interface SensorCreated extends Sensor {
  apiKey: string; // exibido só uma vez
  message: string;
}

export interface SensorReading {
  id: number;
  value: number;
  readAt: string;
  createdAt: string;
  sensorId: number;
}

export interface Alert {
  id: number;
  severity: AlertSeverity;
  alertType: string;
  message: string;
  triggerValue: number;
  isAcknowledged: boolean;
  createdAt: string;
  sensorId: number;
  sensorName: string;
}

export interface PlanSummary {
  plan: PlanType;
  maxSensors: number;
  usedSensors: number;
  dataRetentionDays: number;
  smartAlertsEnabled: boolean;
  pushNotificationsEnabled: boolean;
  planExpiresAt?: string;
  active: boolean;
}

export interface AuthResponse {
  token: string;
  name: string;
  email: string;
  tenantId: number;
}

export interface SubscriptionResponse {
  subscriptionId: string;
  plan: PlanType;
  status: string;
  initPoint: string;
  message: string;
}

export interface CreateSensorRequest {
  name: string;
  location: string;
  type: SensorType;
  unit: string;
  thresholdMin?: number;
  thresholdMax?: number;
  anomalyStdMultiplier?: number;
}

// WebSocket payloads
export interface WsReading {
  id: number;
  value: number;
  readAt: string;
  sensorId: number;
}

export interface WsAlert extends Alert {}