# zwo-mpc

An MCP server that generates Zwift `.zwo` workout files from natural language-style parameters.

## Usage

```bash
npm install
npm run build
npm start
```

For development with hot-reload:

```bash
npm run dev
```

## Tool: `generate_workout`

Accepts natural-language-friendly parameters and returns a `.zwo` XML string ready to drop into your Zwift custom workouts folder.

### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `name` | string | yes | Workout name shown in Zwift |
| `totalDurationMinutes` | number | yes | Total duration in minutes |
| `zones` | number[] | no | Target power zones 1–7 (default: [2]). Main set split evenly. |
| `sportType` | `"bike"` \| `"run"` | no | Default: `bike` |
| `description` | string | no | Workout description |
| `author` | string | no | Author name |
| `warmupMinutes` | number | no | Default: 10 |
| `cooldownMinutes` | number | no | Default: 5 |
| `intervals` | object | no | Interval block (replaces steady-state main set) |
| `segments` | array | no | Fully manual segment list (overrides all auto-generation) |

#### Power Zones

| Zone | Name | % FTP |
|------|------|-------|
| 1 | Recovery | < 56% |
| 2 | Endurance | 56–75% |
| 3 | Tempo | 76–90% |
| 4 | Threshold | 91–105% |
| 5 | VO2Max | 106–120% |
| 6 | Anaerobic | 121–150% |
| 7 | Neuromuscular | > 150% |

### Example: 1-hour zone 2 and 3 ride

```json
{
  "name": "1 Hour Zone 2 and 3",
  "totalDurationMinutes": 60,
  "zones": [2, 3]
}
```

Produces: 10 min warmup → 22.5 min zone 2 → 22.5 min zone 3 → 5 min cooldown.

### Example: Threshold intervals

```json
{
  "name": "Threshold Intervals",
  "totalDurationMinutes": 60,
  "intervals": {
    "repeat": 5,
    "onDurationSeconds": 300,
    "offDurationSeconds": 180,
    "onZone": 4,
    "offZone": 2
  }
}
```

### Example: Fully manual

```json
{
  "name": "Custom",
  "totalDurationMinutes": 45,
  "segments": [
    { "type": "Warmup", "durationSeconds": 600, "powerLow": 0.0, "powerHigh": 0.65 },
    { "type": "SteadyState", "durationSeconds": 1800, "power": 0.83 },
    { "type": "Cooldown", "durationSeconds": 300, "powerLow": 0.0, "powerHigh": 0.65 }
  ]
}
```

## Claude Desktop integration

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "zwo-mpc": {
      "command": "node",
      "args": ["/absolute/path/to/zwo-mpc/dist/index.js"]
    }
  }
}
```

Then prompt Claude with something like _"Create a 1-hour zone 2 and 3 training ride"_ and it will call `generate_workout` and return the `.zwo` XML.
