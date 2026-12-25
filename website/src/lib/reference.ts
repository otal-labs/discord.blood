// The reference: which source files make up which page, and each page as Markdown. The build stops if a file with public
// items is neither on a page nor in INTERNAL, so a new one can't be forgotten.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import GithubSlugger from 'github-slugger';
import { publicItems, type Item } from './blood-source';

interface Source {
	path: string;
	// The rest of the file is public only for other parts of the library.
	only?: string[];
}

interface PageSpec {
	id: string;
	title: string;
	description: string;
	sources: (string | Source)[];
}

interface Section {
	title: string;
	pages: PageSpec[];
}

export interface ReferencePage {
	id: string;
	title: string;
	description: string;
	body: string;
}

const spec = (id: string, title: string, description: string, sources: PageSpec['sources']): PageSpec => ({ id, title, description, sources });
const only = (path: string, ...names: string[]): Source => ({ path, only: names });
const endpoints = (...names: string[]) => names.map((name) => `rest/generated/${name}`);
const model = (...names: string[]) => names.map((name) => `model/generated/${name}`);

const sections: Section[] = [
	{
		title: 'Library',
		pages: [
			spec('running', 'Running a bot', 'The functions that run a bot, its settings, and what its handler gets.', ['interactions/run', 'interactions/settings', 'interactions/update', 'interactions/bot', 'interactions/log', 'interactions/join_voice']),
			spec('commands', 'Commands', 'The derive for commands, its attributes, and registering by hand.', ['interactions/commands/commands', 'interactions/commands/values', only('interactions/commands/derive', 'CommandAttrs', 'ChoiceAttrs', 'CommandKind'), 'interactions/commands/definition', 'interactions/commands/register']),
			spec('features', 'Features', 'The derive for features and its attributes, running a bot made of them, and cron lines.', [
				'interactions/features/feature',
				only('interactions/features/derive', 'FeatureAttrs', 'FeatureKind'),
				'interactions/features/run',
				'interactions/features/list',
				'interactions/features/reply',
				only('interactions/features/help', 'Context.show_help'),
				'interactions/features/cron',
			]),
			spec('context', 'Context', 'Answering an interaction, checking who may do it, and waiting for the next one.', ['interactions/context', 'interactions/checks', 'interactions/typing', 'interactions/wait']),
			spec('components', 'Components', 'Short functions for buttons, menus, layouts and forms, and the IDs they carry.', ['interactions/ui', 'interactions/custom_id', only('interactions/custom_id_derive', 'CustomIdAttrs', 'IdPart')]),
			spec('http-interactions', 'Interactions over HTTP', 'The endpoint Discord calls, and its webhook events.', [only('interactions/http', 'Endpoint', 'MAX_AGE_SECONDS'), 'interactions/webhook_event']),
			spec('testing', 'Testing', "Made-up events for a bot's tests.", ['interactions/testing']),
			spec('gateway', 'Gateway', 'Bare gateway events, commands to the gateway, and resuming after a restart.', [
				only('gateway/client', 'Client', 'Client.Live', 'Config', 'Config.with_info', 'FleetShape', 'RunError', 'run', 'run_envelopes'),
				'gateway/from_settings',
				'gateway/envelope',
				'gateway/command',
				'gateway/event_set',
				only('gateway/inflater', 'Compression'),
				only('gateway/identify_limit', 'SessionLimits'),
				only('gateway/session', 'SavedSession'),
			]),
			spec('events', 'Events', 'Every event the gateway sends, and its data.', ['gateway/events/event', 'gateway/event_kind', 'gateway/events/payloads', 'gateway/activity']),
			spec('intents', 'Intents', 'Which events Discord sends at all.', ['gateway/intents']),
			spec('cache', 'Cache', 'The optional cache, what it keeps, and working out permissions.', ['cache/cache', 'cache/events', 'cache/objects', 'cache/permissions']),
			spec('requests', 'Requests', 'What sends requests to Discord, files, paging, and requests of your own.', ['rest/service', only('rest/live', 'Auth', 'Config'), 'rest/request', only('rest/multipart', 'File'), 'rest/pages']),
			spec('images', 'Images', "The addresses of Discord's images.", ['rest/cdn']),
			spec('basics', 'IDs, times and errors', 'The types every part of the library uses.', ['core/snowflake', 'core/timestamp', 'core/error', 'core/secret', 'core/nullable', 'core/boxed', 'core/raw_json', 'core/json_shapes', 'core/decode']),
			spec('permissions', 'Permissions', 'Every permission a member or role can have.', ['core/permissions']),
			spec('voice', 'Voice', 'Joining a call, playing and receiving audio.', ['voice/connection', 'voice/session']),
		],
	},
	{
		title: 'Endpoints',
		pages: [
			spec('applications', 'Applications', 'Commands, emojis, entitlements and settings of an application.', endpoints('applications')),
			spec('channels', 'Channels', 'Messages, reactions, threads, pins and invites.', endpoints('channels')),
			spec('guilds', 'Guilds', 'Members, roles, bans, channels, events and settings of a server.', endpoints('guilds', 'stage_instances')),
			spec('invites', 'Invites', 'Reading and deleting invites.', endpoints('invites')),
			spec('lobbies', 'Lobbies', 'Lobbies of games.', endpoints('lobbies')),
			spec('oauth2', 'OAuth2', 'Tokens for users, applications and devices.', [...endpoints('oauth2', 'partner_sdk'), 'rest/oauth2']),
			spec('skus', 'SKUs and identities', "Premium offers, subscriptions, and users' accounts in an application's own system.", [...endpoints('skus'), 'rest/documented']),
			spec('stickers', 'Stickers and sounds', "Discord's own stickers and soundboard sounds. A server's own are under Guilds.", endpoints('stickers', 'sticker_packs', 'soundboard_default_sounds')),
			spec('users', 'Users', "The bot's own account, its servers and its connections.", endpoints('users')),
			spec('webhooks', 'Webhooks', 'Webhooks and the messages they send.', endpoints('webhooks')),
			spec('other', 'Gateway, voice and callbacks', "The gateway's address, voice regions and the bare interaction callback.", endpoints('gateway', 'voice', 'interactions')),
		],
	},
	{
		title: 'Types',
		pages: [
			spec('application', 'Applications', "An application, its settings and its users' identities.", [...model('application', 'integration'), 'model/application_identity']),
			spec('audit-log', 'Audit log', "Entries of a server's audit log.", model('audit_log')),
			spec('automod', 'Auto moderation', 'Rules, triggers and actions.', model('automod')),
			spec('channel', 'Channels', 'Channels of every kind, threads and forum tags.', ['model/channel', ...model('channel')]),
			spec('command', 'Commands', "Commands as Discord's API has them.", model('command')),
			spec('component', 'Components', 'Buttons, menus, inputs and layouts.', model('component')),
			spec('embed', 'Embeds', 'Embeds in messages, received and sent.', model('embed')),
			spec('emoji', 'Emojis, stickers and sounds', 'Custom emojis, stickers and soundboard sounds.', model('emoji', 'sticker', 'soundboard')),
			spec('flags', 'Flags', 'Sets of flags on messages, users, channels and more.', ['model/flags']),
			spec('guild', 'Guilds', 'Servers, their settings, onboarding and widgets.', model('guild', 'template')),
			spec('interaction', 'Interactions', 'What a user did with the app, and the answers to it.', ['model/interaction', ...model('interaction_callback')]),
			spec('invite', 'Invites', 'Invites to servers and group DMs.', model('invite')),
			spec('lobby', 'Lobbies', 'Lobbies of games, their members and messages.', model('lobby')),
			spec('member', 'Members and roles', 'Members of a server or team, and roles.', model('member', 'role')),
			spec('message', 'Messages', 'Messages, attachments, reactions and polls.', model('message', 'poll')),
			spec('monetization', 'Monetization', 'SKUs, entitlements and subscriptions.', ['model/sku', ...model('monetization')]),
			spec('oauth2-types', 'OAuth2', 'Tokens, scopes and what a token gives access to.', ['model/oauth2', ...model('oauth2')]),
			spec('scheduled-event', 'Scheduled events', 'Events of a server, once or repeating.', model('scheduled_event')),
			spec('user', 'Users', 'Users, their profiles and connections.', model('user')),
			spec('voice-types', 'Voice and stages', 'Voice states, regions and stage instances.', model('voice', 'stage')),
			spec('webhook', 'Webhooks', 'Webhooks, also in the formats of GitHub and Slack.', model('webhook', 'webhook_compat')),
			spec('other-types', 'Other types', "The gateway's address, themes, activities and the rest.", model('gateway', 'other')),
		],
	},
];

// Public in Blood, because the library's parts are namespaces of one package, but not made for bots.
const INTERNAL = [
	'cache/apply', 'cache/store', 'core/bells', 'gateway/fleet', 'gateway/mail', 'gateway/members', 'gateway/shard', 'interactions/board', 'interactions/commands/limits', 'interactions/commands/names',
	'interactions/commands/runtime', 'interactions/commands/sync', 'interactions/cooldowns', 'interactions/desk', 'interactions/dispatch', 'interactions/features/about', 'interactions/features/conduct', 'interactions/features/derive_list', 'interactions/features/runtime', 'interactions/listen', 'interactions/message', 'rest/limiter',
	'voice/dave/', 'voice/mls/', 'voice/ogg', 'voice/transport', 'ws/',
];

const isType = (item: Item) => !['fn', 'const'].includes(item.kind);
const ownerOf = (item: Item) => (item.name.includes('.') ? item.name.slice(0, item.name.lastIndexOf('.')) : undefined);
const qualified = (item: Item) => `${item.namespace}.${item.name}`;
const ROUTE = /`([A-Z]+) \/([^`]*)`/;

interface Entry extends Item {
	path: string;
}

interface Heading {
	title: string;
	depth: 2 | 3;
	entries: Entry[];
}

const sentence = (words: string) => words[0].toUpperCase() + words.slice(1).replaceAll('-', ' ');

// `/channels/{channel_id}/messages/{message_id}` is about messages, `/channels/{channel_id}` about nothing below it.
const subject = (entry: Entry) => ROUTE.exec(entry.doc)?.[2].replace(/\.\w+$/, '').split('/').slice(1).find((part) => !/[{@]/.test(part));

// Functions in the order of the API's paths, under what they are about. The options only one of them takes go with it.
function endpointHeadings(entries: Entry[]): Heading[] {
	const functions = entries.filter((entry) => entry.kind === 'fn');
	const bySubject = Map.groupBy(functions, (entry) => subject(entry) ?? '');
	const grouped = functions.length > 12;
	const shared = entries.filter((entry) => entry.kind !== 'fn' && functions.filter((fn) => uses(fn, entry)).length !== 1);
	const row = (fn: Entry): Heading => ({ title: fn.name, depth: grouped ? 3 : 2, entries: [fn, ...entries.filter((entry) => entry.kind !== 'fn' && !shared.includes(entry) && uses(fn, entry))] });
	if (!grouped) return [...functions.map(row), ...shared.map((entry): Heading => ({ title: entry.name, depth: 2, entries: [entry] }))];

	const groups = [...bySubject].filter(([key, list]) => key && list.length > 1).toSorted(([a], [b]) => a.localeCompare(b));
	const rest = functions.filter((fn) => !groups.some(([, list]) => list.includes(fn)));
	return [
		...groups.flatMap(([key, list]) => [{ title: sentence(key), depth: 2, entries: [] } satisfies Heading, ...list.map(row)]),
		...(rest.length > 0 ? [{ title: 'General', depth: 2, entries: [] } satisfies Heading, ...rest.map(row)] : []),
		...shared.map((entry): Heading => ({ title: entry.name, depth: 3, entries: [entry] })),
	];
}

const uses = (fn: Entry, type: Entry) => new RegExp(`\\b${type.name}\\b`).test(fn.code);

// Each type, then what belongs to it: constants together, functions one by one.
function libraryHeadings(entries: Entry[]): Heading[] {
	const names = new Set(entries.map(qualified));
	const isPart = (entry: Entry) => ownerOf(entry) !== undefined && names.has(`${entry.namespace}.${ownerOf(entry)}`);
	return entries
		.filter((entry) => !isPart(entry))
		.flatMap((entry) => {
			const parts = entries.filter((part) => part.namespace === entry.namespace && ownerOf(part) === entry.name);
			const constants = parts.filter((part) => part.kind === 'const');
			return [
				{ title: entry.name, depth: 2, entries: [entry, ...constants] } satisfies Heading,
				...parts.filter((part) => part.kind !== 'const').map((part): Heading => ({ title: part.name, depth: 3, entries: [part] })),
			];
		});
}

// Doc comments are Markdown, but a `<` outside code would start HTML.
const prose = (doc: string) =>
	doc
		.split(/(`[^`]*`)/)
		.map((part, index) => (index % 2 ? part : part.replaceAll('<', '&lt;')))
		.join('');

const commented = (entry: Entry) => [...(entry.doc ? entry.doc.split('\n').map((line) => `/// ${line}`.trimEnd()) : []), entry.code].join('\n');

function headingMarkdown({ title, depth, entries: [first, ...more] }: Heading) {
	const lines = [`${'#'.repeat(depth)} ${title}`];
	if (!first) return lines[0];
	if (first.doc) lines.push(prose(first.doc));
	const sameKind = more.every((entry) => entry.kind === 'const');
	const code = [first.code, ...(more.length > 0 ? ['', more.map(commented).join(sameKind ? '\n' : '\n\n')] : [])].join('\n');
	lines.push(`\`\`\`blood namespace=${first.namespace} source=discord/${first.path}.blood#L${first.line}\n${code}\n\`\`\``);
	return lines.join('\n\n');
}

export interface Reference {
	sections: { title: string; pages: { id: string; title: string }[] }[];
	pages: ReferencePage[];
	// The page and anchor of each public item, by its full name.
	anchors: Map<string, string>;
}

let built: Reference | undefined;

export function reference(root: string): Reference {
	return (built ??= build(join(root, 'discord')));
}

function build(directory: string): Reference {
	const read = (path: string) => publicItems(readFileSync(join(directory, `${path}.blood`), 'utf8')).map((item): Entry => ({ ...item, path }));
	const pages: ReferencePage[] = [];
	const anchors = new Map<string, string>();
	const listed = new Set<string>();

	for (const section of sections) {
		for (const page of section.pages) {
			const entries = page.sources.flatMap((source) => {
				const { path, only: names } = typeof source === 'string' ? { path: source } : source;
				listed.add(path);
				const items = read(path);
				const missing = names?.filter((name) => !items.some((item) => item.name === name)) ?? [];
				if (missing.length > 0) throw new Error(`src/lib/reference.ts names ${missing.join(', ')}, which discord/${path}.blood doesn't have`);
				return names ? items.filter((item) => names.includes(item.name)) : items;
			});
			const headings = section.title === 'Endpoints' ? endpointHeadings(entries) : libraryHeadings(section.title === 'Types' ? entries.toSorted((a, b) => Number(isType(b)) - Number(isType(a)) || a.name.localeCompare(b.name)) : entries);
			const id = `docs/reference/${page.id}`;
			const slugger = new GithubSlugger();
			for (const heading of headings) {
				const slug = slugger.slug(heading.title);
				for (const entry of heading.entries) anchors.set(qualified(entry), `${id}/#${slug}`);
			}
			pages.push({ id, title: page.title, description: page.description, body: headings.map(headingMarkdown).join('\n\n') });
		}
	}

	const forgotten = readdirSync(directory, { recursive: true, encoding: 'utf8' })
		.map((file) => relative(directory, join(directory, file)).split(sep).join('/'))
		.filter((file) => file.endsWith('.blood') && !/(_tests|package)\.blood$/.test(file))
		.map((file) => file.replace(/\.blood$/, ''))
		.filter((path) => !listed.has(path) && !INTERNAL.some((internal) => (internal.endsWith('/') ? path.startsWith(internal) : path === internal)) && read(path).length > 0);
	if (forgotten.length > 0) throw new Error(`src/lib/reference.ts has no page for discord/${forgotten.join(', discord/')}. Add them to one, or to INTERNAL`);

	return { sections: sections.map((section) => ({ title: section.title, pages: section.pages.map((page) => ({ id: `docs/reference/${page.id}`, title: page.title })) })), pages, anchors };
}
