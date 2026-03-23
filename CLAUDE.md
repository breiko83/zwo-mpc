# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run build   # compile TypeScript → dist/
npm start       # run compiled server (stdio transport)
npm run dev     # run directly with tsx (no build needed)
```

## Architecture

The server is a single MCP tool server that communicates over stdio using `@modelcontextprotocol/sdk`.

```
src/
  index.ts              — MCP server: registers the generate_workout tool and wires up handlers
  workout-generator.ts  — Pure generation logic: builds SegmentConfig[] and renders .zwo XML
  types.ts              — Shared TypeScript types (GenerateWorkoutParams, SegmentConfig, etc.)
```

### Generation modes (in priority order)

1. **`segments`** provided → render them directly as XML, no auto-generation.
2. **`intervals`** provided → emit a single `<IntervalsT>` block as the main set; remaining time is filled with a recovery `<SteadyState>`. Warmup/cooldown are still auto-generated.
3. **`zones`** provided (default) → split main set time evenly across all specified zones as `<SteadyState>` blocks. Warmup/cooldown are auto-generated.

Auto-generated warmup ramps from zone 1 floor (0.0) up to the midpoint of the lowest listed zone. Cooldown mirrors this.

### Power encoding

All powers are stored as FTP fractions (0.65 = 65% FTP). Zone midpoints are defined in `ZONE_POWER` in `workout-generator.ts`. Zone lower bounds (used for ramp endpoints) are in `ZONE_LOWER`.

### .zwo XML elements

- `<Warmup>` / `<Cooldown>` / `<Ramp>` — use `PowerLow` + `PowerHigh`
- `<SteadyState>` — uses `Power`
- `<IntervalsT>` — uses `Repeat`, `OnDuration`, `OffDuration`, `OnPower`, `OffPower`
- `<FreeRide>` — no power attributes
