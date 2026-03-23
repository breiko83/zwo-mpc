import type { GenerateWorkoutParams, SegmentConfig } from './types.js';

// Power as fraction of FTP — midpoint of each zone's range
const ZONE_POWER: Record<number, number> = {
  1: 0.50, // Recovery      < 56%
  2: 0.65, // Endurance  56–75%
  3: 0.83, // Tempo      76–90%
  4: 0.98, // Threshold  91–105%
  5: 1.13, // VO2Max    106–120%
  6: 1.35, // Anaerobic 121–150%
  7: 1.60, // Neuromuscular > 150%
};

// Lower bound of each zone (used for warmup/cooldown ramp endpoints)
const ZONE_LOWER: Record<number, number> = {
  1: 0.00,
  2: 0.56,
  3: 0.76,
  4: 0.91,
  5: 1.06,
  6: 1.21,
  7: 1.51,
};

function zonePower(zone: number): number {
  return ZONE_POWER[zone] ?? 0.65;
}

function zoneLower(zone: number): number {
  return ZONE_LOWER[zone] ?? 0.50;
}

function fmt(n: number): string {
  // Zwift uses many decimal places — keep 6 for compatibility
  return n.toFixed(6);
}

function renderSegment(seg: SegmentConfig): string {
  const cadenceAttr = seg.cadence ? ` Cadence="${seg.cadence}"` : '';

  switch (seg.type) {
    case 'Warmup':
    case 'Cooldown':
    case 'Ramp':
      return (
        `    <${seg.type}` +
        ` Duration="${seg.durationSeconds}"` +
        ` PowerLow="${fmt(seg.powerLow ?? 0.50)}"` +
        ` PowerHigh="${fmt(seg.powerHigh ?? 0.75)}"` +
        `${cadenceAttr}/>`
      );

    case 'SteadyState':
      return (
        `    <SteadyState` +
        ` Duration="${seg.durationSeconds}"` +
        ` Power="${fmt(seg.power ?? 0.65)}"` +
        `${cadenceAttr}/>`
      );

    case 'IntervalsT':
      return (
        `    <IntervalsT` +
        ` Repeat="${seg.repeat}"` +
        ` OnDuration="${seg.onDurationSeconds}"` +
        ` OffDuration="${seg.offDurationSeconds}"` +
        ` OnPower="${fmt(seg.onPower ?? 1.0)}"` +
        ` OffPower="${fmt(seg.offPower ?? 0.50)}"` +
        `${cadenceAttr}/>`
      );

    case 'FreeRide':
      return `    <FreeRide Duration="${seg.durationSeconds}"${cadenceAttr}/>`;
  }
}

function buildSegments(params: GenerateWorkoutParams): SegmentConfig[] {
  // Full manual control — use segments as-is
  if (params.segments && params.segments.length > 0) {
    return params.segments;
  }

  const totalSeconds = params.totalDurationMinutes * 60;
  const warmupSeconds = (params.warmupMinutes ?? 10) * 60;
  const cooldownSeconds = (params.cooldownMinutes ?? 5) * 60;
  const mainSeconds = totalSeconds - warmupSeconds - cooldownSeconds;

  if (mainSeconds <= 0) {
    throw new Error(
      `totalDurationMinutes (${params.totalDurationMinutes}) is too short for the ` +
        `warmup (${params.warmupMinutes ?? 10} min) + cooldown (${params.cooldownMinutes ?? 5} min).`
    );
  }

  const zones = params.zones ?? [2];
  const lowestZone = Math.min(...zones);
  const segments: SegmentConfig[] = [];

  // Warmup: ramp from zone 1 floor up to the lowest target zone midpoint
  segments.push({
    type: 'Warmup',
    durationSeconds: warmupSeconds,
    powerLow: zoneLower(1),
    powerHigh: zonePower(lowestZone),
  });

  if (params.intervals) {
    const { repeat, onDurationSeconds, offDurationSeconds, onZone, offZone } =
      params.intervals;

    segments.push({
      type: 'IntervalsT',
      repeat,
      onDurationSeconds,
      offDurationSeconds,
      onPower: zonePower(onZone),
      offPower: zonePower(offZone),
    });

    // Fill any leftover time with steady recovery
    const intervalsSeconds = repeat * (onDurationSeconds + offDurationSeconds);
    const remaining = mainSeconds - intervalsSeconds;
    if (remaining >= 60) {
      segments.push({
        type: 'SteadyState',
        durationSeconds: remaining,
        power: zonePower(offZone),
      });
    }
  } else {
    // Distribute main set evenly across all specified zones
    const perZoneSeconds = Math.round(mainSeconds / zones.length);
    for (let i = 0; i < zones.length; i++) {
      // Last zone absorbs any rounding remainder
      const duration =
        i === zones.length - 1
          ? mainSeconds - perZoneSeconds * (zones.length - 1)
          : perZoneSeconds;

      segments.push({
        type: 'SteadyState',
        durationSeconds: duration,
        power: zonePower(zones[i]),
      });
    }
  }

  // Cooldown: ramp back down from lowest target zone to zone 1 floor
  segments.push({
    type: 'Cooldown',
    durationSeconds: cooldownSeconds,
    powerLow: zoneLower(1),
    powerHigh: zonePower(lowestZone),
  });

  return segments;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateWorkoutXml(params: GenerateWorkoutParams): string {
  const segments = buildSegments(params);
  const segmentLines = segments.map(renderSegment).join('\n');

  const author = escapeXml(params.author ?? 'zwo-mpc');
  const name = escapeXml(params.name);
  const description = escapeXml(params.description ?? '');
  const sportType = params.sportType ?? 'bike';

  return `<workout_file>
  <author>${author}</author>
  <name>${name}</name>
  <description>${description}</description>
  <sportType>${sportType}</sportType>
  <tags/>
  <workout>
${segmentLines}
  </workout>
</workout_file>`;
}
