// Writes rfc9420.json: the MLS working group's test vectors for cipher suite 2, without the largest trees.
// Run: node discord/voice/testdata/rfc9420.mjs
import { writeFileSync } from "node:fs";

const base =
  "https://raw.githubusercontent.com/mlswg/mls-implementations/66e31c515528f7e69c4ad440fcedb733f4b0bf33/test-vectors";
const load = async (name) => (await fetch(`${base}/${name}.json`)).json();
const suite2 = async (name) => (await load(name)).filter((vector) => vector.cipher_suite === 2);
const small = (limit) => (vector) => JSON.stringify(vector).length < limit;

const vectors = {
  lengths: await load("deserialization"),
  crypto_basics: (await suite2("crypto-basics"))[0],
  key_schedule: (await suite2("key-schedule"))[0],
  transcript_hashes: (await suite2("transcript-hashes"))[0],
  tree_validation: (await suite2("tree-validation")).filter(small(8000)),
  treekem: (await suite2("treekem")).filter(small(17000)),
};
writeFileSync(new URL("rfc9420.json", import.meta.url), JSON.stringify(vectors) + "\n");
