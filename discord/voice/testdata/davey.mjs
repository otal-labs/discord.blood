// Records davey-founder.json and davey-joiner.json: calls between davey (another DAVE implementation)
// and this package, with this script as the voice gateway. The Blood side's randomness is seeded, so each round replays the
// steps so far and prints what the new ones give. Everything that Blood sends is checked by davey here.
//
// Run from the workspace root, with davey installed anywhere:
//   npm install --prefix /tmp/davey @snazzah/davey@0.2.1
//   node discord/voice/testdata/davey.mjs /tmp/davey/node_modules/@snazzah/davey/index.js
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createPrivateKey, createPublicKey, generateKeyPairSync, sign } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { promisify } from "node:util";

const { DAVESession } = createRequire(import.meta.url)(resolve(process.argv[2]));
const run = promisify(execFile);
const CHANNEL = "600";
const BLOOD = "1001";

// The TLS encoding that MLS uses.
const u8 = (n) => Buffer.from([n]);
const u16 = (n) => Buffer.from([n >> 8, n & 255]);
const u32 = (n) => Buffer.concat([u16(n >>> 16), u16(n & 0xffff)]);
const u64 = (n) => { const out = Buffer.alloc(8); out.writeBigUInt64BE(BigInt(n)); return out; };
const opaque = (data) => {
  const bytes = Buffer.from(data);
  const length = bytes.length < 64 ? u8(bytes.length) : bytes.length < 16384 ? u16(bytes.length | 0x4000) : u32((bytes.length | 0x80000000) >>> 0);
  return Buffer.concat([length, bytes]);
};

/** Discord's part in a group: it proposes who joins and leaves. */
class Gateway {
  constructor() {
    this.key = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey;
    const { x, y } = createPublicKey(createPrivateKey(this.key.export({ format: "pem", type: "pkcs8" }))).export({ format: "jwk" });
    const point = Buffer.concat([u8(4), Buffer.from(x, "base64url"), Buffer.from(y, "base64url")]);
    this.externalSender = Buffer.concat([opaque(point), u16(1), opaque(u8(0))]);
    this.epoch = 0;
  }
  proposal(body) {
    const content = Buffer.concat([
      u16(1), u16(1), opaque(u64(CHANNEL)), u64(this.epoch), u8(2), u32(0), opaque(""), u8(2), body,
    ]);
    const signed = Buffer.concat([opaque("MLS 1.0 FramedContentTBS"), opaque(content)]);
    return Buffer.concat([content, opaque(sign("sha256", signed, this.key))]);
  }
  add(keyPackage) { return this.proposal(Buffer.concat([u16(1), keyPackage])); }
  remove(leaf) { return this.proposal(Buffer.concat([u16(3), u32(leaf)])); }
}

/** This package's client, driven through the test that replays the recording. */
class Blood {
  constructor(name) {
    this.name = name;
    this.file = new URL(`davey-${name}.json`, import.meta.url);
    this.steps = [];
    this.sequence = 0;
  }
  /** Adds a step and returns a function that gives its output, replaying only when one is missing. */
  step(kind, input, user = 0) {
    const step = { kind, user, input, out: null };
    this.steps.push(step);
    return async () => {
      if (!step.out) await this.replay();
      return step.out;
    };
  }
  async replay() {
    this.save();
    const { stdout, stderr } = await run("blood", ["test", "discord/voice", "-k", `${this.name} with davey`, "--show-output"]);
    for (const [, i, out] of (stdout + stderr).matchAll(new RegExp(`@@ ${this.name} (\\d+) (.*)`, "g"))) {
      this.steps[i].out = JSON.parse(out);
    }
    assert(this.steps.every((step) => step.out), stdout + stderr);
  }
  save() { writeFileSync(this.file, JSON.stringify(this.steps) + "\n"); }
  text(op, d) { return this.step("text", JSON.stringify({ op, d })); }
  binary(op, payload) {
    return this.step("binary", Buffer.concat([u16(++this.sequence), u8(op), payload]).toString("hex"));
  }
  async describe() {
    const secret_key = Array.from({ length: 32 }, (_, i) => i);
    const [out] = await this.text(4, { mode: "aead_xchacha20_poly1305_rtpsize", secret_key, dave_protocol_version: 1 })();
    return this.payload(26, out);
  }
  payload(op, out) {
    const bytes = Buffer.from(out, "hex");
    assert.equal(bytes[0], op);
    return bytes.subarray(1);
  }
}

const davey = (user, gateway) => {
  const session = new DAVESession(1, user, CHANNEL);
  session.setExternalSender(gateway.externalSender);
  return session;
};
const users = [BLOOD, "2001", "2002"];
const append = (...proposals) => opaque(Buffer.concat(proposals));
const propose = (session, proposals) => session.processProposals(0, proposals, users);

/** Splits what Blood sent into the commit, which davey is told of, and the welcome after it. */
const splitCommit = (message) => {
  // The commit ends with its 32-byte membership tag; the welcome starts with the cipher suite.
  for (let at = 100; at < message.length - 40; at++) {
    if (message[at] === 0x20 && message[at + 33] === 0 && message[at + 34] === 2) {
      const rest = message.subarray(at + 35);
      const size = rest[0] >> 6;
      const length = size === 0 ? rest[0] : size === 1 ? rest.readUInt16BE(0) & 0x3fff : 0;
      const after = 35 + at + (size === 0 ? 1 : 2) + length;
      if (length > 100 && after < message.length && (message[after] & 0xc0) === 0x40 && after + 2 + (message.readUInt16BE(after) & 0x3fff) === message.length) {
        return [message.subarray(0, at + 33), message.subarray(at + 33)];
      }
    }
  }
  return [message, undefined];
};

let spoken = 0;
/** Sends frames of a few sizes each way between Blood and a davey client. */
const talk = async (blood, session, user) => {
  const frames = [1, 160, 700].map((size) => {
    const opus = Buffer.alloc(size, ++spoken);
    const theirs = session.encryptOpus(opus).toString("hex");
    return { opus, sealed: blood.step("seal", opus.toString("hex")), opened: blood.step("open", theirs, Number(user)) };
  });
  for (const { opus, sealed, opened } of frames) {
    assert.deepEqual(session.decrypt(BLOOD, 0, Buffer.from((await sealed())[0], "hex")), opus);
    assert.deepEqual(await opened(), [opus.toString("hex")]);
  }
};
const settle = (session, id) => { session.prepareTransition(id, 1); if (id) session.executeTransition(id); };
const sameCode = async (out, session) => assert.equal((await out()).at(-1), `code ${session.voicePrivacyCode}`);
/** Runs a transition on the Blood side: ready, then execute. */
const execute = async (blood, prepared, id, session) => {
  assert.equal((await prepared()).at(-1), JSON.stringify({ op: 23, d: { transition_id: id } }));
  await sameCode(blood.text(22, { transition_id: id }), session);
};

// Blood's commit founds the group.
const founder = async () => {
  const gateway = new Gateway();
  const blood = new Blood("founder");
  const alice = davey("2001", gateway);
  await blood.describe();
  blood.binary(25, gateway.externalSender);
  blood.text(11, { user_ids: ["2001"] });
  const [out] = await blood.binary(27, Buffer.concat([u8(0), append(gateway.add(alice.getSerializedKeyPackage()))]))();
  const [commit, welcome] = splitCommit(blood.payload(28, out));
  alice.processWelcome(welcome, users);
  settle(alice, 0);
  await sameCode(blood.binary(29, Buffer.concat([u16(0), commit])), alice);
  gateway.epoch = 1;
  await talk(blood, alice, "2001");

  // Alice hands over to Bob in one epoch, which takes an update path and a welcome with its secret.
  const bob = davey("2002", gateway);
  blood.text(11, { user_ids: ["2002"] });
  const [swap] = await blood.binary(27, Buffer.concat([u8(0), append(gateway.remove(1), gateway.add(bob.getSerializedKeyPackage()))]))();
  const [second, forBob] = splitCommit(blood.payload(28, swap));
  bob.processWelcome(forBob, users);
  settle(bob, 7);
  await execute(blood, blood.binary(29, Buffer.concat([u16(7), second])), 7, bob);
  await talk(blood, bob, "2002");
  blood.save();
};

// Davey founds the group and welcomes Blood.
const joiner = async () => {
  const gateway = new Gateway();
  const blood = new Blood("joiner");
  const alice = davey("2001", gateway);
  const keyPackage = await blood.describe();
  blood.binary(25, gateway.externalSender);
  blood.text(11, { user_ids: ["2001", "2002"] });
  const invited = propose(alice, append(gateway.add(keyPackage)));
  alice.processCommit(invited.commit);
  settle(alice, 0);
  gateway.epoch = 1;
  await sameCode(blood.binary(30, Buffer.concat([u16(0), invited.welcome])), alice);
  await talk(blood, alice, "2001");
  // A VP8 key frame keeps its first ten bytes readable, so its footer lists a range.
  const video = Buffer.from(Array.from({ length: 60 }, (_, i) => i));
  const clear = blood.step("open", alice.encrypt(1, 2, video).toString("hex"), 2001);
  assert.deepEqual(await clear(), [video.toString("hex")]);
  const inFlight = Buffer.from("sent before the change");
  const late = alice.encryptOpus(inFlight).toString("hex");

  // Bob joins with Blood's commit, which has no path.
  const bob = davey("2002", gateway);
  const addBob = append(gateway.add(bob.getSerializedKeyPackage()));
  propose(alice, addBob);
  const [commit, welcome] = splitCommit(blood.payload(28, (await blood.binary(27, Buffer.concat([u8(0), addBob]))())[0]));
  alice.processCommit(commit);
  bob.processWelcome(welcome, users);
  settle(alice, 1);
  settle(bob, 1);
  gateway.epoch = 2;
  await execute(blood, blood.binary(29, Buffer.concat([u16(1), commit])), 1, bob);
  await talk(blood, bob, "2002");
  assert.deepEqual(await blood.step("open", late, 2001)(), [inFlight.toString("hex")]);

  // Alice leaves with Bob's commit: Blood has to follow davey's update path.
  const removeAlice = append(gateway.remove(0));
  blood.binary(27, Buffer.concat([u8(0), removeAlice]));
  const theirs = propose(bob, removeAlice);
  bob.processCommit(theirs.commit);
  settle(bob, 2);
  gateway.epoch = 3;
  await execute(blood, blood.binary(29, Buffer.concat([u16(2), theirs.commit])), 2, bob);
  await talk(blood, bob, "2002");

  // Alice returns with Bob's commit, and leaves again with Blood's, which davey has to follow.
  const back = davey("2001", gateway);
  const addAlice = append(gateway.add(back.getSerializedKeyPackage()));
  blood.binary(27, Buffer.concat([u8(0), addAlice]));
  const third = propose(bob, addAlice);
  bob.processCommit(third.commit);
  back.processWelcome(third.welcome, users);
  settle(bob, 3);
  settle(back, 3);
  gateway.epoch = 4;
  await execute(blood, blood.binary(29, Buffer.concat([u16(3), third.commit])), 3, back);
  await talk(blood, back, "2001");
  const removeAgain = append(gateway.remove(0));
  propose(bob, removeAgain);
  const [ours] = await blood.binary(27, Buffer.concat([u8(0), removeAgain]))();
  const last = blood.payload(28, ours);
  bob.processCommit(last);
  settle(bob, 4);
  gateway.epoch = 5;
  await execute(blood, blood.binary(29, Buffer.concat([u16(4), last])), 4, bob);
  await talk(blood, bob, "2002");

  // Blood can't use a welcome it already used, so it asks to be added again. Bob's commit removes its
  // old self and adds the new one: the welcome then carries a path secret.
  const [flag, again] = await blood.binary(30, Buffer.concat([u16(5), invited.welcome]))();
  assert.equal(flag, JSON.stringify({ op: 31, d: { transition_id: 5 } }));
  const rejoin = propose(bob, append(gateway.remove(1), gateway.add(blood.payload(26, again))));
  bob.processCommit(rejoin.commit);
  settle(bob, 6);
  await execute(blood, blood.binary(30, Buffer.concat([u16(6), rejoin.welcome])), 6, bob);
  await talk(blood, bob, "2002");
  blood.save();
};
await Promise.all([founder(), joiner()]);
