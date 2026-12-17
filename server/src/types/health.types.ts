import type { HEALTH_STATUS, SERVICE_NAME, SERVICE_STATUS } from '../consts/health.consts';

export type HealthStatus = (typeof HEALTH_STATUS)[keyof typeof HEALTH_STATUS];

export type ServiceStatus = (typeof SERVICE_STATUS)[keyof typeof SERVICE_STATUS];

export type ServiceName = (typeof SERVICE_NAME)[keyof typeof SERVICE_NAME];

export interface HealthCheck {
  name: ServiceName;
  ping: () => Promise<void>;
}

export interface HealthReport {
  status: HealthStatus;
  services: Partial<Record<ServiceName, ServiceStatus>>;
}
