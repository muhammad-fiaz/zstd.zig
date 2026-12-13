---
title: Compression
description: Compress data with zstd.zig using CompressionOptions and numeric levels.
keywords: "zstd compression guide, compression options, compression level, compress data in zig, zstd frame encoding"
---

# Compression

## One-Shot Compression

The simplest way to compress data - default level `3`:

```zig
const zstd = @import("zstd");

const compressed = try zstd.compress(allocator, data);
defer allocator.free(compressed);
```

`compress` signature from:

```zig
pub fn compress(allocator: std.mem.Allocator, src: []const u8) anyerror![]u8
```

## Compressed Block Encoding

Compression follows the Zstandard 1.6.0 specification: block headers,
literal sections, and FSE-encoded sequence sections all conform exactly.


`compress` emits spec-compliant `Compressed_Block`s natively:

- LZ77 match finding over a hash chain (4-byte hash, configurable depth)
- Raw/RLE literal sections per the literals header spec (1/2/3-byte sizes)
- Sequence section with predefined FSE tables for literal-length, offset and
  match-length codes, plus extra-bit tails - encoded through native Zig
  FSE table construction and symbol encoding
- Automatic fallback to `Raw_Block` when compression does not help

## Compression Levels (i32)

Levels are plain `i32`, range `-131072` to `22` (see `zstd.minCLevel()` / `zstd.maxCLevel()`). Use `zstd.compressWithLevel` for numeric control:

```zig
// Numeric levels 1-22 (and negative levels for fast modes)
const fast = try zstd.compressWithLevel(allocator, data, 1);
defer allocator.free(fast);
const balanced = try zstd.compressWithLevel(allocator, data, 3);
defer allocator.free(balanced);
const best = try zstd.compressWithLevel(allocator, data, 19);
defer allocator.free(best);
const custom = try zstd.compressWithLevel(allocator, data, 12);
defer allocator.free(custom);

// Helpers
const min = zstd.minCLevel();     // -131072
const max = zstd.maxCLevel();     // 22
const def = zstd.defaultCLevel(); // 3
```

`compressWithLevel` signature:

```zig
pub fn compressWithLevel(allocator: std.mem.Allocator, src: []const u8, level: i32) anyerror![]u8
```

> **Note:** Compression levels are plain `i32` values (e.g. `zstd.CLEVEL_DEFAULT`, or 1 to 22).

## CompressionOptions

For fine-grained control use `zstd.compressWithOptions`:

```zig
pub const CompressionOptions = struct {
    level: i32 = 3,
    windowLog: u8 = 0,
    hashLog: u8 = 0,
    chainLog: u8 = 0,
    searchLog: u8 = 0,
    minMatch: u8 = 0,
    targetLength: u32 = 0,
    strategy: ?Strategy = null,
    checksum: bool = false,
    dictId: u32 = 0,
    dictionary: ?*const Dictionary = null,
    preparedDictionary: ?*const PreparedDictionary = null,
    contentSize: ?u64 = null,
    longDistanceMatching: bool = false,
    ldmHashLog: u8 = 0,
    ldmBucketSizeLog: u8 = 0,
    ldmMinMatch: u32 = 0,
    ldmHashRateLog: u8 = 0,
    workers: usize = 0,
    jobSize: usize = 0,
    overlapLog: u8 = 0,
    io: ?std.Io = null,
};
```

```zig
const opts = zstd.CompressionOptions{
    .level = 9,
    .checksum = true,
    .windowLog = 20,
    .strategy = .lazy2,
};
const compressed = try zstd.compressWithOptions(allocator, data, opts);
defer allocator.free(compressed);

// Or derive tuned options for a level + source size
var tuned = zstd.getCompressionParameters(12, data.len, 0);
tuned.checksum = true;
const c2 = try zstd.compressWithOptions(allocator, data, tuned);
defer allocator.free(c2);
```

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `level` | `i32` | `3` | Compression level (`minCLevel`..`maxCLevel`) |
| `windowLog` | `u8` | `0` | Window log override (0 = auto) |
| `hashLog` | `u8` | `0` | Hash log override |
| `chainLog` | `u8` | `0` | Chain log override |
| `searchLog` | `u8` | `0` | Search log override |
| `minMatch` | `u8` | `0` | Minimum match length |
| `targetLength` | `u32` | `0` | Target length |
| `strategy` | `?Strategy` | `null` | `fast, dfast, greedy, lazy, lazy2, btlazy2, btopt, btultra, btultra2`; `null` uses the level's strategy |
| `checksum` | `bool` | `false` | Enable XXH64 checksum |
| `dictId` | `u32` | `0` | Dictionary ID for frame header |
| `dictionary` | `?*const Dictionary` | `null` | Dictionary content the encoder may match into |
| `preparedDictionary` | `?*const PreparedDictionary` | `null` | Prepared dictionary with entropy tables |
| `contentSize` | `?u64` | `null` | Pledged source size (null = auto) |
| `longDistanceMatching` | `bool` | `false` | Enable long-distance matching |
| `ldmHashLog` / `ldmBucketSizeLog` / `ldmMinMatch` / `ldmHashRateLog` | `u8` / `u8` / `u32` / `u8` | `0` | LDM tuning; `0` uses level defaults |
| `workers` | `usize` | `0` | Worker thread count (`0` = single-threaded) |
| `jobSize` / `overlapLog` | `usize` / `u8` | `0` | Multithreaded job size and overlap |
| `io` | `?std.Io` | `null` | IO interface for worker-pool synchronization |


## Reusable CompressionContext

For compressing multiple buffers with the same settings:

```zig
var cctx = zstd.CompressionContext.init(allocator);
defer cctx.deinit();

// Or with level
var cctx2 = zstd.CompressionContext.initWithLevel(allocator, 9);
defer cctx2.deinit();

// Compress with allocator
const c1 = try cctx.compressAlloc(data1);
defer allocator.free(c1);

const c2 = try cctx.compressAlloc(data2);
defer allocator.free(c2);

// Compress into preallocated buffer
var buf: [4096]u8 = undefined;
const written = try cctx.compress(&buf, data);
```

### CompressionContext Methods

| Method | Signature | Description |
|--------|-----------|-------------|
| `init` | `init(allocator: Allocator) CompressionContext` | Create with default level `3` |
| `initWithLevel` | `initWithLevel(allocator: Allocator, level: i32) CompressionContext` | Create with numeric level |
| `deinit` | `deinit(self: *CompressionContext) void` | Release resources |
| `setLevel` | `setLevel(self: *CompressionContext, level: i32) void` | Change compression level |
| `setChecksum` | `setChecksum(self: *CompressionContext, flag: bool) void` | Enable/disable checksum |
| `setWindowLog` | `setWindowLog(self: *CompressionContext, log: u8) void` | Set window log |
| `setPledgedSrcSize` | `setPledgedSrcSize(self: *CompressionContext, size: ?u64) void` | Set content size for header |
| `compress` | `compress(self: *CompressionContext, dst: []u8, src: []const u8) !usize` | Compress into preallocated buffer |
| `compressAlloc` | `compressAlloc(self: *CompressionContext, src: []const u8) anyerror![]u8` | Compress with allocator |
| `reset` | `reset(self: *CompressionContext) void` | Reset streaming state |

```zig
cctx.setLevel(5);
cctx.setChecksum(true);
cctx.setWindowLog(22);
cctx.setPledgedSrcSize(@as(?u64, data.len));
cctx.reset(); // reuse for new job
```


## compressBound / compressInto

Pre-allocate output buffers. `compressBound` is a worst-case guarantee, not an
estimate: a buffer of exactly that size holds the frame for any input of that
length, at any level. It fails only for a size the format cannot represent
(at or above `MAX_INPUT_SIZE`), rather than wrapping.

```zig
const bound = try zstd.compressBound(src.len);
var buf = try allocator.alloc(u8, bound);
defer allocator.free(buf);

const written = try zstd.compressInto(allocator, buf, src, 3);
```

`compressInto` returns `error.DstSizeTooSmall` when `dst` is below the bound, so
a short buffer is reported rather than yielding a truncated frame.

## Checksum

Enable frame checksum for data integrity verification:

```zig
const opts = zstd.CompressionOptions{ .checksum = true };
const compressed = try zstd.compressWithOptions(allocator, data, opts);
defer allocator.free(compressed);
// The decompressor will verify the checksum automatically; use DecompressionOptions.forceIgnoreChecksum to skip
```

## Memory Management & Safety

1. **Client-Controlled Allocations**: Every dynamic allocation in the compression pipeline requires an explicit caller-passed `allocator: std.mem.Allocator`.
2. **Buffer Lifetime Management**: All compressed byte slices returned by `compress*` functions are managed and freed by the caller via `defer allocator.free(slice)`.
3. **Zero-Allocation Fixed Buffer Compression**:
   - `compressBound(src.len)` provides a mathematical upper bound on the compressed frame size.
   - `compressInto(allocator, dst, src, level)` compresses directly into the caller's pre-allocated `dst` slice, returning bytes written and performing zero allocations for output storage.
4. **Safety & Bounds Protection**:
   - Input sizes exceeding architectural limits are caught immediately with `error.SrcSizeTooLarge`.
   - Small destination buffers return `error.DstSizeTooSmall` without buffer overflows.
