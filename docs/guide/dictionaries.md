---
title: Dictionaries
description: Use dictionary compression for better ratios on similar data.
keywords: "zstd dictionary guide, dictionary compression, shared history, prepared dictionary, dictionary training"
---

> **Spec conformance:** zstd.zig implements the [Zstandard 1.6.0 specification](https://github.com/facebook/zstd/blob/dev/doc/zstd_compression_format.md) natively in Zig - every algorithm, frame element, and default table in this document follows that version.


# Dictionaries

Dictionary compression achieves significantly better compression ratios when compressing many similar small buffers (e.g., database records, JSON objects, log entries).

## Dictionary Type

`Dictionary` is defined:

```zig
pub const Dictionary = struct {
    data: []u8, // includes 8-byte header (magic + dictId)
    id: u32,
    allocator: std.mem.Allocator,
    content_offset: usize = 0,
    entropy: ?EntropyTables = null,

    pub fn deinit(self: *Dictionary) void
    pub fn dictId(self: *const Dictionary) u32
    pub fn content(self: *const Dictionary) []const u8 // raw content without header
    pub fn entropyTables(self: *const Dictionary) ?*const EntropyTables
};
```

Top-level helpers:

```zig
pub fn loadDictionary(allocator: std.mem.Allocator, data: []const u8) ZstdError!Dictionary
pub fn createDictionaryFromData(allocator: std.mem.Allocator, data: []const u8, dictId: u32) ZstdError!Dictionary
```

```zig
const zstd = @import("zstd");

// Create a dictionary from raw bytes with an explicit ID
var dict = try zstd.createDictionaryFromData(allocator, raw_bytes, 12345);
defer dict.deinit();
std.debug.print("ID={d} size={d}\n", .{ dict.dictId(), dict.data.len });
std.debug.print("content len={d}\n", .{ dict.content().len });

// Load an existing dictionary blob (preserves its stored dictId)
var loaded = try zstd.loadDictionary(allocator, dict.data);
defer loaded.deinit();
std.debug.assert(loaded.dictId() == dict.dictId());
```

### Compressing with a Dictionary

Pass the dictionary in `CompressionOptions`; the encoder may match back into
its content and records its ID in the frame header:

```zig
const compressed = try zstd.compressWithOptions(allocator, data, .{
    .level = 9,
    .dictionary = &dict,
});
defer allocator.free(compressed);

// Verify via header
const hdr = try zstd.getFrameHeader(compressed);
std.debug.assert(hdr.dictId == dict.dictId());

// Decoding needs the same dictionary.
const decompressed = try zstd.decompressWithOptions(allocator, compressed, .{
    .dictionary = &dict,
});
defer allocator.free(decompressed);
```


## DictionaryBuilder

`DictionaryBuilder` is defined:

```zig
pub const DictBuilderParams = struct {
    dictSize: usize = 112640,
    dictId: u32 = 0,
    level: u32 = 3,
};

pub const DictionaryBuilder = struct {
    pub fn init(allocator: std.mem.Allocator, params: DictBuilderParams) DictionaryBuilder
    pub fn train(self: *DictionaryBuilder, samples: []const []const u8) anyerror!Dictionary
    pub fn trainCover(self: *DictionaryBuilder, samples: []const []const u8, k: usize, d: usize) anyerror!Dictionary
    pub fn trainFastCover(self: *DictionaryBuilder, samples: []const []const u8, k: usize, d: usize, f: u32, accel: u32) anyerror!Dictionary
};
```

Helper functions (same file):

```zig
pub fn trainFromSamples(allocator, samples, params) !Dictionary
pub fn trainCoverImpl(allocator, samples, params, k, d) !Dictionary
pub fn trainFastCoverImpl(allocator, samples, params, k, d, f, accel) !Dictionary
```

### Training a Dictionary

```zig
const samples = &[_][]const u8{
    sample1, sample2, sample3, sample4, sample5,
};

var builder = zstd.DictionaryBuilder.init(allocator, .{ .dictSize = 8192, .dictId = 42 });
var dict = try builder.train(samples);
defer dict.deinit();

// Cover variants (k = capacity, d = dict bits)
var cdict = try builder.trainCover(samples, 6, 8);
defer cdict.deinit();

var fdict = try builder.trainFastCover(samples, 6, 8, 6, 2);
defer fdict.deinit();
```

Training requires at least one non-empty sample; content is synthesized from the samples in the current implementation.

### Full Example (mirrors `examples/dictionary_training.zig`)

```zig
var samples: std.ArrayList([]const u8) = .empty;
defer samples.deinit(allocator);
for (0..100) |i| {
    const s = try std.fmt.allocPrint(allocator, "sample {d}: common header payload {d}", .{ i, i % 10 });
    try samples.append(allocator, s);
}
defer for (samples.items) |s| allocator.free(s);

var builder = zstd.DictionaryBuilder.init(allocator, .{ .dictSize = 8192 });
var d = try builder.train(samples.items);
defer d.deinit();

var cd = try builder.trainCover(samples.items, 6, 8);
defer cd.deinit();

var fd = try builder.trainFastCover(samples.items, 6, 8, 6, 2);
defer fd.deinit();
```

## Running the Dictionary Examples

```bash
zig build run-dictionary_compression
zig build run-dictionary_training
```

## Memory Management & Safety

1. **Dictionary Memory Ownership**: `Dictionary` structures manage their own allocated buffer (`data`). Always call `defer dict.deinit()`.
2. **Caller Sample Ownership**: Sample byte slices passed into `DictionaryBuilder` are read-only and retained by the caller; training allocates only the resulting dictionary.
3. **Prepared State Lifecycle**: `PreparedDictionary` instances allocate parsed entropy tables that must be released with `defer prepared_dict.deinit()`.
4. **Safety Verification**: Dictionaries are validated for corrupt or truncated headers, returning `error.DictionaryCorrupted` or `error.DictionaryWrong` when mismatched.
