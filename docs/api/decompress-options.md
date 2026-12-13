---
title: DecompressionOptions
description: "Every DecompressionOptions field: window limit, checksum policy, dictionary binding, and dictionary-ID matching."
keywords: "DecompressionOptions, window limit, checksum verification, dictionary option, zstd decompression options"
---

> **Spec conformance:** zstd.zig implements the [Zstandard 1.6.0 specification](https://github.com/facebook/zstd/blob/dev/doc/zstd_compression_format.md) natively in Zig - every algorithm, frame element, and default table in this document follows that version.


# DecompressionOptions

Options for decompression safety limits, re-exported as `zstd.DecompressionOptions`.

## Definition

```zig
pub const DecompressionOptions = struct {
    maxWindowSize: usize = 1 << 27,
    forceIgnoreChecksum: bool = false,
    dictionary: ?*const Dictionary = null,
    requireDictionaryMatch: bool = false,
};
```

## Fields

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `maxWindowSize` | `usize` | `1 << 27` (128 MiB) | Maximum allowed window size for decompression safety |
| `forceIgnoreChecksum` | `bool` | `false` | If true, skip XXH64 checksum verification |
| `dictionary` | `?*const Dictionary` | `null` | Dictionary whose content logically precedes each frame |
| `requireDictionaryMatch` | `bool` | `false` | Reject frames whose dictionary ID is neither zero nor the attached dictionary's ID |

## Usage

Use `zstd.decompressWithOptions` for a one-shot decode with limits and a dictionary:

```zig
const zstd = @import("zstd");

const opts = zstd.DecompressionOptions{
    .maxWindowSize = 1 << 27,
    .forceIgnoreChecksum = false,
};
const data = try zstd.decompressWithOptions(allocator, compressed, opts);
defer allocator.free(data);
```

Limits can also be attached to a reusable context:

```zig
var dctx = zstd.DecompressionContext.init(allocator);
defer dctx.deinit();
dctx.setMaxWindowSize(1 << 27);
dctx.setDictionary(&dict);
const out = try dctx.decompressAlloc(compressed);
defer allocator.free(out);
```

The `Decoder` wrapper applies the whole options struct at once, including
`dictionary` and `requireDictionaryMatch`:

```zig
var dec = zstd.Decoder.init(allocator, .{
    .maxWindowSize = 1 << 27,
    .dictionary = &dict,
    .requireDictionaryMatch = true,
});
defer dec.deinit();
const out2 = try dec.decompressAlloc(compressed);
defer allocator.free(out2);
```

