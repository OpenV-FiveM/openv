/** The four forensic streams (docs/00-vision-and-architecture.md §3.7). Every state change lands in exactly one. */
export const TELEMETRY_STREAMS = ['ledger', 'config_audit', 'world_activity', 'security_telemetry'] as const;
export type TelemetryStream = (typeof TELEMETRY_STREAMS)[number];
