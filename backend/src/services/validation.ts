// Service call allowlist validation

const ALLOWLIST: Record<string, string[]> = {
  alarm_control_panel: ['alarm_arm_home', 'alarm_arm_away', 'alarm_disarm'],
  notify: ['bella_vista_announce'],
  camera: [], // No camera services allowed initially
  // Common entity services
  light: ['turn_on', 'turn_off', 'toggle'],
  switch: ['turn_on', 'turn_off', 'toggle'],
  fan: ['turn_on', 'turn_off', 'toggle'],
  cover: ['open_cover', 'close_cover', 'stop_cover', 'toggle'],
  climate: ['set_temperature', 'set_hvac_mode', 'turn_on', 'turn_off'],
  lock: ['lock', 'unlock'],
  media_player: ['turn_on', 'turn_off', 'media_play_pause', 'volume_up', 'volume_down'],
  vacuum: ['start', 'pause', 'stop', 'return_to_base'],
  input_boolean: ['turn_on', 'turn_off', 'toggle'],
  input_number: ['set_value'],
  input_select: ['select_option'],
  input_text: ['set_value'],
  scene: ['turn_on'],
  script: ['turn_on'],
  automation: ['trigger', 'turn_on', 'turn_off'],
  button: ['press'],
  number: ['set_value'],
  select: ['select_option'],
  text: ['set_value'],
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

