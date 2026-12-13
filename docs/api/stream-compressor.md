---
title: StreamingCompressor
description: "StreamingCompressor (CStream): incremental compression, EndDirective flushing, and bounded output buffers."
keywords: "StreamingCompressor, CStream, incremental compression, EndDirective, zstd streaming api"
---

> **Spec conformance:** zstd.zig implements the [Zstandard 1.6.0 specification](https://github.com/facebook/zstd/blob/dev/doc/zstd_compression_format.md) natively in Zig - every algorithm, frame element, and default table in this document follows that version.


# StreamingCompressor

Process data in chunks for streaming compression. Useful when data doesn't fit in memory. Re-exported as `zstd.StreamingCompressor` / `zstd.CStream`.

## Definition

```zig
pub const StreamingCompressor = struct {
    allocator: std.mem.Allocator,
    options: CompressionOptions,
    buffer: std.ArrayList(u8),
    checksum_state: ChecksumState,
    finished: bool,
    header_written: bool,
    level: i32,
    // ...
};
pub const CStream = StreamingCompressor;
pub const EndDirective = enum { cont, flush, end };
```

## Methods

### `init`

Create with numeric level (`i32`):

```zig
pub fn init(allocator: std.mem.Allocator, level: i32) !StreamingCompressor
```

```zig
var comp = try zstd.StreamingCompressor.init(allocator, 3);
defer comp.deinit();
// alias
var comp2 = try zstd.CStream.init(allocator, 6);
defer comp2.deinit();
```

### `initWithOptions`

Create with full `CompressionOptions`:

```zig
pub fn initWithOptions(allocator: std.mem.Allocator, options: CompressionOptions) StreamingCompressor
```

```zig
var comp = zstd.StreamingCompressor.initWithOptions(allocator, .{
    .level = 9,
    .checksum = true,
    .windowLog = 20,
    .strategy = .lazy2,
});
defer comp.deinit();
```

### `deinit`

```zig
pub fn deinit(self: *StreamingCompressor) void
```

### `setPledgedSrcSize`

```zig
pub fn setPledgedSrcSize(self: *StreamingCompressor, size: ?u64) void
```

### `setChecksumFlag`

```zig
pub fn setChecksumFlag(self: *StreamingCompressor, flag: bool) void
```

### `compressStream`

Feed data into the stream:

```zig
pub fn compressStream(self: *StreamingCompressor, out: []u8, in_data: []const u8, directive: EndDirective)
    ZstdError!struct { inConsumed: usize, outProduced: usize, remaining: usize }
```

```zig
var out: [1 << 16]u8 = undefined;
const r1 = try comp.compressStream(out[0..], chunk1, .cont);
// r1.inConsumed == chunk1.len, r1.outProduced = bytes written to out, r1.remaining = buffered bytes

const r2 = try comp.compressStream(out[r1.outProduced..], chunk2, .flush);
const fin = try comp.compressStream(out[r1.outProduced + r2.outProduced ..], &[_]u8{}, .end);
```

### `reset`

Reset for reuse:

```zig
pub fn reset(self: *StreamingCompressor) void
```

## EndDirective

```zig
pub const EndDirective = enum { cont, flush, end };
```

| Directive | Description |
|-----------|-------------|
| `.cont` | Keep the stream open; full blocks are emitted as they arrive, a partial block stays buffered |
| `.flush` | Flush buffered data as block(s) |
| `.end` | Finalize stream, emit last blocks + checksum if enabled |

## Complete Example

```zig
var cstream = try zstd.StreamingCompressor.init(allocator, 3);
defer cstream.deinit();
var out_buf: [1 << 16]u8 = undefined;
var total: usize = 0;
for (chunks, 0..) |chunk, i| {
    const dir: zstd.EndDirective = if (i == chunks.len - 1) .end else .flush;
    const res = try cstream.compressStream(out_buf[total..], chunk, dir);
    total += res.outProduced;
}
```

## Memory Management & Safety

1. **Explicit Stream Allocator**: `StreamingCompressor.init` and `initWithOptions` receive `allocator: std.mem.Allocator`.
2. **Deterministic Cleanup**: Always call `defer cstream.deinit()`. This frees the internal block accumulation buffer and any temporary match-finder tables.
3. **Caller-Managed I/O Slices**: `compressStream` writes directly into the caller's slice `out: []u8` with zero per-chunk heap allocations.
4. **Out-of-the-Box Memory Safety**: Stream state transitions (`.cont`, `.flush`, `.end`) prevent double-finalization or writing after closure. Bounds checking ensures no slice out-of-bounds writes occur.

