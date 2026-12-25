import { Client, Events, GatewayIntentBits } from 'discord.js';
import { readFileSync } from 'node:fs';

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildPresences, GatewayIntentBits.MessageContent],
  // The fake Discord has no global limit, and waiting for one would be all this measures.
  rest: { api: `http://127.0.0.1:${process.env.PORT}/api`, globalRequestsPerSecond: Infinity },
});
let started, cpu, seen = 0;
client.on(Events.MessageCreate, async (message) => {
  if (message.content === '!start') {
    started = process.hrtime.bigint(); cpu = process.cpuUsage();
    if (process.env.SCENARIO !== 'rest') return;
    for (; seen < Number(process.env.COUNT); seen++) await message.channel.send('Pong!');
  } else if (message.content !== '!done') { if (message.author.username && message.content.length) seen++; return; }
  const used = process.cpuUsage(cpu);
  const wall = Number(process.hrtime.bigint() - started) / 1e6;
  const total = process.cpuUsage();
  const peak = Number(/VmHWM:\s+(\d+)/.exec(readFileSync('/proc/self/status', 'utf8'))[1]);
  console.log(JSON.stringify({ wall_ms: wall, cpu_ms: (used.user + used.system) / 1e3, total_cpu_ms: (total.user + total.system) / 1e3, peak_kb: peak, seen }));
  process.exit(0);
});
client.login('MTEw.bench.token');
