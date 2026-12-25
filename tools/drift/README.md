# Drift

Discord's OpenAPI file lacks fields and values that its documentation has. This compares the documentation with the library's types, so
that a missing one doesn't go unnoticed:

```sh
blood run tools/drift
```

`docs.tsv` has the names and values from the documentation's tables, one table to a line: the type that has them, the table's place and its
members. CI compares it with the types, and needs no copy of the documentation. After a change of the documentation, write it anew from a
clone of [discord/discord-api-docs](https://github.com/discord/discord-api-docs):

```sh
blood run tools/drift -- ../discord-api-docs
```

It's from commit `391bea74b9b5850901ccc1c61443f7adf31ce5d1`. A table that was there before keeps its type. For a new one the tool guesses, so
look at the first column in the diff. `-` is for tables that no type stands for, and `A|B` for one that several types share.

If a type lacks something, add it: to `EXTRA_FIELDS` or `EXTRA_VALUES` in `tools/gen/names.blood` for a generated type. What's missing on
purpose stands in `left_out.blood`, with the reason.
