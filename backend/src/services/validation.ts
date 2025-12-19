// Service call allowlist validation

const ALLOWLIST: Record<string, string[]> = {
  alarm_control_panel: ['alarm_arm_home', 'alarm_arm_away', 'alarm_disarm'],
  notify: ['bella_vista_announce'],
  camera: [], // No camera services allowed initially
};

export function validateServiceCall(domain: string, service: string): { valid: boolean; error?: string } {
  const allowedServices = ALLOWLIST[domain];
  
  if (!allowedServices) {
    return {
      valid: false,
      error: `Domain '${domain}' is not allowed`,
    };
  }
  
  if (!allowedServices.includes(service)) {
    return {
      valid: false,
      error: `Service '${domain}.${service}' is not in the allowlist. Allowed services: ${allowedServices.join(', ')}`,
    };
  }
  
  return { valid: true };
}

