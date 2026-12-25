# Generator

Writes `discord/model/generated` and `discord/rest/generated` from `openapi.json`:

```sh
blood run tools/gen
```

Run it from the workspace root. The output depends only on `openapi.json` and the tables in `names.blood`.

`openapi.json` is `specs/openapi.json` of
[discord/discord-api-spec](https://github.com/discord/discord-api-spec) at commit
`860a27080be053cf05dc1a7f810eec5e0631ef43`, under the MIT license (copyright Discord).

If the generated files don't parse, delete both folders first: Blood reads the whole workspace before it runs anything.

After an update of the file, the generator stops at anything it can't name, such as a new union. Add it to
`names.blood`.
