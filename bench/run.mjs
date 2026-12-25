// Runs every library against the fake Discord, interleaved so background load hits all of them alike, and prints medians.
// node run.mjs [--runs 5] [--only blood,discordjs] [--scenario message,presence,start,rest] [--json]
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values: args } = parseArgs({ options: {
  runs: { type: 'string', default: '5' }, only: { type: 'string' }, json: { type: 'boolean' },
  scenario: { type: 'string', default: 'message,presence,start,rest' }, timeout: { type: 'string', default: '60' },
} });
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
// Fast libraries get more events, so every measurement lasts long enough to trust.
const LIBRARIES = {
  blood: { name: 'discord.blood', cmd: [at('bin/client')], count: 2_000_000 },
  // The same bot, decoding only the three fields it reads. No other library here offers that, so it's a row of its own.
  bloodfields: { name: 'discord.blood, 3 fields only', cmd: [at('bin/client')], count: 2_000_000, env: { BLOOD_FIELDS: '1' }, scenarios: ['message'] },
  discordgo: { name: 'discordgo', cmd: [at('rivals/discordgo/bin/client')], count: 100_000 },
  discordjs: { name: 'discord.js', cmd: [process.execPath, at('rivals/discordjs/client.mjs')], count: 100_000 },
  discordnet: { name: 'Discord.Net', cmd: [at('rivals/discordnet/bin/out/discordnet')], count: 100_000 },
};
const line = (child) => new Promise((resolve, reject) => {
  let text = '';
  child.stdout.on('data', (d) => { text += d; const end = text.indexOf('\n'); if (end >= 0) resolve(text.slice(0, end)); });
  child.on('exit', (code) => reject(new Error(`${child.spawnfile} ended with ${code}: ${text}`)));
});
async function measure(library, scenario) {
  const count = scenario === 'rest' ? 3000 : Math.ceil(library.count / 1024) * 1024;
  const env = { ...process.env, SCENARIO: scenario, COUNT: count };
  const server = spawn(process.execPath, [at('server.mjs')], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  let client, timer;
  try {
    const port = await line(server);
    client = spawn(library.cmd[0], library.cmd.slice(1), { env: { ...env, ...library.env, PORT: port }, stdio: ['ignore', 'pipe', 'inherit'] });
    const result = JSON.parse(await Promise.race([line(client), new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${library.name} timed out`)), args.timeout * 1000);
    })]));
    if (scenario === 'message' && result.seen !== count) throw new Error(`${library.name} saw ${result.seen} of ${count} events`);
    return { ns_wall: result.wall_ms * 1e6 / count, ns_cpu: result.cpu_ms * 1e6 / count, startup_cpu_ms: result.total_cpu_ms, peak_mb: result.peak_kb / 1024 };
  } finally { clearTimeout(timer); client?.kill('SIGKILL'); server.kill('SIGKILL'); }
}
const median = (xs) => xs.toSorted((a, b) => a - b)[Math.floor(xs.length / 2)];
const only = args.only?.split(',') ?? Object.keys(LIBRARIES);
const picked = only.filter((key) => existsSync(LIBRARIES[key].cmd.at(-1)));
const report = {};
for (const scenario of args.scenario.split(',')) {
  const running = picked.filter((key) => LIBRARIES[key].scenarios?.includes(scenario) ?? true);
  const samples = Object.fromEntries(running.map((key) => [key, []]));
  for (let run = 0; run < Number(args.runs); run++) for (const key of running) samples[key].push(await measure(LIBRARIES[key], scenario));
  report[scenario] = Object.fromEntries(running.map((key) => [LIBRARIES[key].name,
    Object.fromEntries(Object.keys(samples[key][0]).map((field) => [field, median(samples[key].map((s) => s[field]))]))]));
}
if (args.json) console.log(JSON.stringify(report, null, 2));
else for (const [scenario, rows] of Object.entries(report)) {
  const unit = scenario === 'rest' ? 'request' : 'event';
  console.log(`\n${scenario}`);
  console.table(Object.fromEntries(Object.entries(rows).map(([name, r]) => [name, scenario === 'start'
    ? { 'CPU to start (ms)': +r.startup_cpu_ms.toFixed(1), 'peak memory (MB)': +r.peak_mb.toFixed(1) }
    : { [`time per ${unit} (ns)`]: Math.round(r.ns_wall), [`CPU per ${unit} (ns)`]: Math.round(r.ns_cpu), 'peak memory (MB)': +r.peak_mb.toFixed(1) }])));
}
