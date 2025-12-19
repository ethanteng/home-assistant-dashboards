// Shared TypeScript types for backend

export interface HAEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
  last_changed?: string;
  last_updated?: string;
}

export interface NormalizedEntity {
  entity_id: string;
  domain: string;
  name: string;
  state: string;
  attributes: Record<string, any>;
}

export interface ServiceCall {
  domain: string;
  service: string;
  target?: {
    entity_id?: string | string[];
    area_id?: string | string[];
  };
  data?: Record<string, any>;
}

export interface PinsData {
  pinned: string[];
  hidden: string[];
}

export interface ServiceDefinition {
  [service: string]: {
    description?: string;
    fields?: Record<string, any>;
  };
}

export interface ServicesResponse {
  [domain: string]: ServiceDefinition;
}

