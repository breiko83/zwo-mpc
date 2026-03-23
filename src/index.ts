import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { generateWorkoutXml } from './workout-generator.js';
import type { GenerateWorkoutParams } from './types.js';

const server = new Server(
  { name: 'zwo-mpc', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'generate_workout',
      description:
        'Generate a Zwift .zwo workout XML file. ' +
        'Provide totalDurationMinutes + zones for auto-generation, ' +
        'add intervals for interval blocks, or supply segments for full control.',
      inputSchema: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: 'Workout name shown in Zwift',
          },
          description: {
            type: 'string',
            description: 'Optional workout description',
          },
          author: {
            type: 'string',
            description: 'Author name (default: zwo-mpc)',
          },
          sportType: {
            type: 'string',
            enum: ['bike', 'run'],
            description: 'Sport type (default: bike)',
          },
          totalDurationMinutes: {
            type: 'number',
            description: 'Total workout duration in minutes',
          },
          zones: {
            type: 'array',
            items: { type: 'number', minimum: 1, maximum: 7 },
            description:
              'Target power zones (1–7): ' +
              '1=Recovery (<56% FTP), 2=Endurance (56–75%), 3=Tempo (76–90%), ' +
              '4=Threshold (91–105%), 5=VO2Max (106–120%), ' +
              '6=Anaerobic (121–150%), 7=Neuromuscular (>150%). ' +
              'Main set is split evenly across all listed zones.',
          },
          warmupMinutes: {
            type: 'number',
            description: 'Warmup duration in minutes (default: 10)',
          },
          cooldownMinutes: {
            type: 'number',
            description: 'Cooldown duration in minutes (default: 5)',
          },
          intervals: {
            type: 'object',
            description:
              'Optional interval block that replaces the steady-state main set. ' +
              'Any remaining time after the intervals is filled with recovery.',
            properties: {
              repeat: {
                type: 'number',
                description: 'Number of interval repetitions',
              },
              onDurationSeconds: {
                type: 'number',
                description: 'Work interval duration in seconds',
              },
              offDurationSeconds: {
                type: 'number',
                description: 'Recovery interval duration in seconds',
              },
              onZone: {
                type: 'number',
                minimum: 1,
                maximum: 7,
                description: 'Power zone for the work interval',
              },
              offZone: {
                type: 'number',
                minimum: 1,
                maximum: 7,
                description: 'Power zone for the recovery interval',
              },
            },
            required: ['repeat', 'onDurationSeconds', 'offDurationSeconds', 'onZone', 'offZone'],
          },
          segments: {
            type: 'array',
            description:
              'Explicit segment list for full manual control. ' +
              'Overrides zones/intervals/warmup/cooldown auto-generation entirely.',
            items: {
              type: 'object',
              properties: {
                type: {
                  type: 'string',
                  enum: ['Warmup', 'Cooldown', 'SteadyState', 'IntervalsT', 'Ramp', 'FreeRide'],
                },
                durationSeconds: { type: 'number' },
                power: {
                  type: 'number',
                  description: 'Power as fraction of FTP (e.g. 0.75 = 75% FTP). Used by SteadyState.',
                },
                powerLow: {
                  type: 'number',
                  description: 'Lower power bound (fraction of FTP). Used by Warmup/Cooldown/Ramp.',
                },
                powerHigh: {
                  type: 'number',
                  description: 'Upper power bound (fraction of FTP). Used by Warmup/Cooldown/Ramp.',
                },
                cadence: { type: 'number', description: 'Target cadence in RPM' },
                repeat: { type: 'number', description: 'IntervalsT: number of repetitions' },
                onDurationSeconds: { type: 'number', description: 'IntervalsT: work interval seconds' },
                offDurationSeconds: { type: 'number', description: 'IntervalsT: recovery interval seconds' },
                onPower: { type: 'number', description: 'IntervalsT: work power (fraction of FTP)' },
                offPower: { type: 'number', description: 'IntervalsT: recovery power (fraction of FTP)' },
              },
              required: ['type'],
            },
          },
        },
        required: ['name', 'totalDurationMinutes'],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name !== 'generate_workout') {
    throw new Error(`Unknown tool: ${request.params.name}`);
  }

  const params = request.params.arguments as unknown as GenerateWorkoutParams;

  try {
    const xml = generateWorkoutXml(params);
    return {
      content: [{ type: 'text', text: xml }],
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      content: [{ type: 'text', text: `Error: ${message}` }],
      isError: true,
    };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error('zwo-mpc MCP server running on stdio');
