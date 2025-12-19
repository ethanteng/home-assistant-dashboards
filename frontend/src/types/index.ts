// Frontend TypeScript types

export interface Entity {
  entity_id: string;
  domain: string;
  name: string;
  state: string;
  attributes: Record<string, any>;
}

export interface PinsData {
  pinned: string[];
  hidden: string[];
}

export interface ActivityEvent {
  id: string;
  timestamp: Date;
  entityName: string;
  entityId: string;
  oldState?: string;
  newState: string;
  important: boolean;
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

