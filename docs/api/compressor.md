---
title: CompressionContext
description: Reusable compression context with parameter control.
keywords: "CompressionContext, reusable compressor, set compression level, set parameters, reset context"
---

> **Spec conformance:** zstd.zig implements the [Zstandard 1.6.0 specification](https://github.com/facebook/zstd/blob/dev/doc/zstd_compression_format.md) natively in Zig - every algorithm, frame element, and default table in this document follows that version.


# CompressionContext

A reusable compression context. Create once, compress multiple buffers with the same settings. Re-exported as `zstd.CompressionContext`.

## Definition

```zig
pub const CompressionContext = struct {
    allocator: std.mem.Allocator,
    options: CompressionOptions,
    stream: StreamingCompressor,
    // ...
};
```

## Methods

### `init`

Create with default level (`3`):

```zig
pub fn init(allocator: std.mem.Allocator) CompressionContext
```

```zig
var cctx = zstd.CompressionContext.init(allocator);
defer cctx.deinit();
```

### `initWithLevel`

Create with numeric `i32` level:

```zig
pub fn initWithLevel(allocator: std.mem.Allocator, level: i32) CompressionContext
```

```zig
var cctx = zstd.CompressionContext.initWithLevel(allocator, 9);
defer cctx.deinit();
```

### `deinit`

Release streaming buffer:

```zig
pub fn deinit(self: *CompressionContext) void
```

### `setLevel`

Change compression level:

```zig
pub fn setLevel(self: *CompressionContext, level: i32) void
```

```zig
cctx.setLevel(5);
```

### `setChecksum`

Enable/disable checksum:

```zig
pub fn setChecksum(self: *CompressionContext, flag: bool) void
```

### `setWindowLog`

Set window log override:

```zig
pub fn setWindowLog(self: *CompressionContext, log: u8) void
```

`0` restores automatic sizing; other values are clamped to the valid range.

### `setLongDistanceMatching`

Enable or disable long-distance matching:

```zig
pub fn setLongDistanceMatching(self: *CompressionContext, enable: bool) void
```

### `setStrategy`

Override the level's search strategy:

```zig
pub fn setStrategy(self: *CompressionContext, strategy: Strategy) void
```

### `setOptions`

Apply a whole `CompressionOptions` struct:

```zig
pub fn setOptions(self: *CompressionContext, options: CompressionOptions) !void
```

Fails only when options require allocating multithreaded state and that
allocation fails. Use it to change level, checksum, dictionary, LDM parameters,
and worker count in one call.

### `setWorkers`

Set the worker count for multithreaded compression:

```zig
pub fn setWorkers(self: *CompressionContext, count: usize) !void
```

### `setDictionary`

Attach (or clear, with `null`) a dictionary:

```zig
pub fn setDictionary(self: *CompressionContext, dictionary: ?*const Dictionary) void
```

### `setPledgedSrcSize`

Set content size for frame header:

```zig
pub fn setPledgedSrcSize(self: *CompressionContext, size: ?u64) void
```

```zig
cctx.setPledgedSrcSize(@as(?u64, data.len));
cctx.setPledgedSrcSize(null); // unknown
```

### `compress`

Compress into pre-allocated buffer:

```zig
pub fn compress(self: *CompressionContext, dst: []u8, src: []const u8) !usize
```

```zig
var buf: [4096]u8 = undefined;
const written = try cctx.compress(&buf, data);
```

### `compressAlloc`

Compress with allocator (convenience):

```zig
pub fn compressAlloc(self: *CompressionContext, src: []const u8) anyerror![]u8
```

```zig
const compressed = try cctx.compressAlloc(data);
defer allocator.free(compressed);
```

### `reset`

Reset streaming state for reuse:

```zig
pub fn reset(self: *CompressionContext) void
```

```zig
cctx.reset();
```

## Example

```zig
var cctx = zstd.CompressionContext.init(allocator);
defer cctx.deinit();

// First compression (default 3)
const c1 = try cctx.compressAlloc(data1);
defer allocator.free(c1);

// Change level and compress again
cctx.setLevel(9);
cctx.setChecksum(true);
const c2 = try cctx.compressAlloc(data2);
defer allocator.free(c2);

// Into fixed buffer
var buf: [8192]u8 = undefined;
const n = try cctx.compress(&buf, data3);
```

## `Encoder`

`zstd.Encoder` is a high-level client-side compression abstraction that wraps `CompressionContext` and supports explicit concurrency and parameter control:

```zig
pub const Encoder = struct {
    pub fn init(allocator: std.mem.Allocator, options: CompressionOptions) !Encoder;
    pub fn deinit(self: *Encoder) void;
    pub fn reset(self: *Encoder) void;
    pub fn compress(self: *Encoder, src: []const u8) ![]u8;
    pub fn compressInto(self: *Encoder, dst: []u8, src: []const u8) !usize;
    pub fn setLevel(self: *Encoder, level: i32) void;
    pub fn setChecksum(self: *Encoder, flag: bool) void;
    pub fn setWorkers(self: *Encoder, count: usize) !void;
};
```

### Usage

```zig
var encoder = try zstd.Encoder.init(allocator, .{ .level = 5, .checksum = true });
defer encoder.deinit();

const compressed = try encoder.compress("Hello World");
defer allocator.free(compressed);

// Enable multithreaded compression explicitly
try encoder.setWorkers(4);
const mt_compressed = try encoder.compress(large_data);
defer allocator.free(mt_compressed);
```

## `Compressor`

`zstd.Compressor` is a direct alias for `zstd.CompressionContext` matching client naming conventions.

## Memory Management & Safety

1. **Explicit Allocator Initialization**: `CompressionContext`, `Compressor`, and `Encoder` require `allocator: std.mem.Allocator` at initialization. All dynamic tables and buffers are allocated via this allocator.
2. **Context Cleanup**: Call `defer cctx.deinit()` (or `defer encoder.deinit()`) immediately after initialization to ensure all scratch workspaces, entropy tables, and match finder buffers are freed.
3. **Allocation Lifecycle**:
   - `compressAlloc(...)` and `encoder.compress(...)` allocate and return a `[]u8` owned by the caller. Free it with `defer allocator.free(result)`.
   - `compress(dst, src)` and `compressInto(dst, src)` perform zero allocations at compression time, writing directly into the caller-owned `dst` buffer.
4. **Bounds Enforcement**: Buffers are rigorously checked before any write. A destination buffer smaller than the compressed output safely returns `error.DstSizeTooSmall` without buffer overflows.


