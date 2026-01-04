export enum ServerStatus {
  ONLINE = 'ONLINE',
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL',
  OFFLINE = 'OFFLINE',
}

export type ConnectionType = 'HTTP_AGENT' | 'SSH_SIM' | 'SNMP_SIM';

export interface TrafficPoint {
  time: string;
  inbound: number; // MB/s
  outbound: number; // MB/s
}

export interface ServerData {
  id: string;
  name: string;
  ip: string;
  port: number; // Added port
  region: string;
  connectionType: ConnectionType;
  status: ServerStatus;
  uptime: number; // seconds
  cpuLoad: number; // percentage 0-100
  memoryUsage: number; // percentage 0-100
  diskUsage: number; // percentage 0-100
  temperature: number; // celsius
  trafficHistory: TrafficPoint[];
  dailyTrafficIn: number; // GB
  dailyTrafficOut: number; // GB
  lastSeen?: Date; // To track real connection health
}

export interface AnalysisResult {
  summary: string;
  recommendations: string[];
  status: 'healthy' | 'warning' | 'critical';
}