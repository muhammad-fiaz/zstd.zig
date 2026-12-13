---
title: Strategy & Compression Levels
description: Strategy enum and numeric compression levels from -131072 to 22, with match-finder selection.
keywords: "zstd strategy, compression levels, Strategy enum, match finder, numeric level range"
---

# Strategy & Compression Levels

There is no `CLevel` enum - compression levels are plain `i32`.

## Levels

Levels are `i32` in range `c_level_min = -131072` to `c_level_max = 22`, with `c_level_default = 3`. Helpers:

```zig
pub fn minCLevel() i32                // -131072
pub fn maxCLevel() i32                // 22
pub fn defaultCLevel() i32            // 3
pub fn versionString() []const u8     // "0.0.6"
pub fn versionNumber() u32            // 6
pub fn specVersionString() []const u8 // "1.6.0"
pub fn specVersionNumber() u32        // 10600
```

Use with `zstd.compressWithLevel` or `CompressionContext.initWithLevel`:

```zig
// Numeric levels
const c1 = try zstd.compressWithLevel(allocator, data, 1);  // fast
defer allocator.free(c1);
const c2 = try zstd.compressWithLevel(allocator, data, 3);  // default
defer allocator.free(c2);
const c3 = try zstd.compressWithLevel(allocator, data, 19); // best
defer allocator.free(c3);

// With context
var cctx = zstd.CompressionContext.initWithLevel(allocator, 12);
defer cctx.deinit();
cctx.setLevel(6);

// Via options
const opts = zstd.CompressionOptions{ .level = 9 };
const c4 = try zstd.compressWithOptions(allocator, data, opts);
defer allocator.free(c4);

// Tuned via getCompressionParameters
var tuned = zstd.getCompressionParameters(12, data.len, 20);
```

## Strategy

`Strategy` is re-exported as `zstd.Strategy`:

```zig
pub const Strategy = enum(u8) {
    fast = 1,
    dfast = 2,
    greedy = 3,
    lazy = 4,
    lazy2 = 5,
    btlazy2 = 6,
    btopt = 7,
    btultra = 8,
    btultra2 = 9,
};
```

Set via `CompressionOptions.strategy`:

```zig
const opts = zstd.CompressionOptions{
    .level = 12,
    .strategy = .btopt,
    .windowLog = 20,
};
const compressed = try zstd.compressWithOptions(allocator, data, opts);
defer allocator.free(compressed);
```

Available strategies:

| Strategy | Value | Description |
|----------|-------|-------------|
| `.fast` | 1 | Fast mode |
| `.dfast` | 2 | Double-fast |
| `.greedy` | 3 | Greedy |
| `.lazy` | 4 | Lazy |
| `.lazy2` | 5 | Lazy2 |
| `.btlazy2` | 6 | BT + Lazy2 |
| `.btopt` | 7 | BT Opt |
| `.btultra` | 8 | BT Ultra |
| `.btultra2` | 9 | BT Ultra2 |

## Memory Management & Safety

1. **Explicit Client-Side Allocator**: All allocating functions require an explicit `std.mem.Allocator`. No global or hidden memory allocations occur.
2. **Buffer Lifetime & Ownership**: Every slice returned by `compress*` functions is owned exclusively by the caller and must be released with `defer allocator.free(...)`.
3. **Context Lifecycle**: A `CompressionContext` allocates internal search tables and workspaces upon `init` / `initWithLevel` and completely frees them when `deinit()` is called.
4. **Memory Safety**: Strategies, match finders, and window buffers validate all array bounds with indices. Malformed inputs or unfulfillable bounds return explicit `ZstdError` codes rather than causing memory unsafety.

## Removed Old API

| Old (removed) | New |
|---------------|-----|
| `CLevel` enum (`fastest=1, default=3, best=19, @enumFromInt`) | `i32` + `minCLevel()/maxCLevel()/defaultCLevel()` |
| `CLevel.toInt()` / `CLevel.fromInt()` | plain `i32` |
| `CompressOptions { level: CLevel }` | `CompressionOptions { level: i32 }` |
