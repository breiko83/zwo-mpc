export type SportType = 'bike' | 'run';

export type ZoneNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface IntervalConfig {
  repeat: number;
  onDurationSeconds: number;
  offDurationSeconds: number;
  onZone: ZoneNumber;
  offZone: ZoneNumber;
}

export interface SegmentConfig {
  type: 'Warmup' | 'Cooldown' | 'SteadyState' | 'IntervalsT' | 'Ramp' | 'FreeRide';
  durationSeconds?: number;
  power?: number;
  powerLow?: number;
  powerHigh?: number;
  cadence?: number;
  repeat?: number;
  onDurationSeconds?: number;
  offDurationSeconds?: number;
  onPower?: number;
  offPower?: number;
}

export interface GenerateWorkoutParams {
  name: string;
  description?: string;
  author?: string;
  sportType?: SportType;
  totalDurationMinutes: number;
  zones?: ZoneNumber[];
  warmupMinutes?: number;
  cooldownMinutes?: number;
  intervals?: IntervalConfig;
  segments?: SegmentConfig[];
}
