---
title: Installation
description: How to install and set up zstd.zig in your Zig project.
keywords: "install zstd.zig, zig fetch, build.zig.zon, zig 0.17.1, zig dependency setup, package installation"
---

> **Spec conformance:** zstd.zig implements the [Zstandard 1.6.0 specification](https://github.com/facebook/zstd/blob/dev/doc/zstd_compression_format.md) natively in Zig - every algorithm, frame element, and default table in this document follows that version.


# Installation

## Requirements

- **Zig 0.17.1** (required) - download from [ziglang.org](https://ziglang.org/download/)
- No external dependencies required - pure Zig implementation
- Supported OS: Windows 10+, Linux, macOS
- Supported architectures: x86_64, aarch64, x86

::: warning Version Requirement
This library targets the new **Zig 0.17.1** release and standard library APIs (`std.Io`, language builtins, etc.). **Zig 0.16.0 is not supported** in this release (`v0.0.6+`). If your project is still on Zig 0.16.0, please use library version **0.0.3** (the previous stable release).
:::

## Setup

### Method 1: Zig Fetch (Recommended) - Latest Release (Zig 0.17.1)

```bash
zig fetch --save https://github.com/muhammad-fiaz/zstd.zig/archive/refs/tags/0.0.6.tar.gz
```

This corresponds to `build.zig.zon` version `0.0.6`:

```zig
.{
    .name = .zstd,
    .version = "0.0.6",
    .minimum_zig_version = "0.17.1",
    // ...
}
```

> **On Zig 0.16?** Zig 0.16.0 is not supported in `v0.0.6+`. Fetch the previous stable release instead:
>
> ```bash
> zig fetch --save https://github.com/muhammad-fiaz/zstd.zig/archive/refs/tags/0.0.3.tar.gz
> ```

### Method 2: Zig Fetch (Dev Branch - Latest Updates)

Use the latest development version from the `dev` branch:

```bash
zig fetch --save git+https://github.com/muhammad-fiaz/zstd.zig.git
```

### Method 3: Manual `build.zig.zon` Configuration

Add the dependency to your `build.zig.zon`:

```zig
.dependencies = .{
    .zstd = .{
        .url = "https://github.com/muhammad-fiaz/zstd.zig/archive/refs/tags/0.0.6.tar.gz",
        .hash = "...", // Run `zig fetch --save <url>` to generate the hash.
    },
},
```

### Method 4: Local Source Checkout

Clone the repository locally:

```bash
git clone https://github.com/muhammad-fiaz/zstd.zig.git
cd zstd.zig
zig build
```

To use a local checkout from another project, add a path dependency to your `build.zig.zon`:

```zig
.dependencies = .{
    .zstd = .{
        .path = "../zstd.zig",
    },
},
```

### Wire into `build.zig`

After adding the dependency, import the module in your `build.zig`:

```zig
const target = b.standardTargetOptions(.{});
const optimize = b.standardOptimizeOption(.{});

const zstd_dep = b.dependency("zstd", .{
    .target = target,
    .optimize = optimize,
});
exe.root_module.addImport("zstd", zstd_dep.module("zstd"));
```

### Use in your code

```zig
const zstd = @import("zstd");

// You're ready to go!
const compressed = try zstd.compress(allocator, data);
defer allocator.free(compressed);

const decompressed = try zstd.decompress(allocator, compressed);
defer allocator.free(decompressed);
```

For repeated work, prefer one reusable context instead of one-shot calls:

```zig
var ctx = zstd.Context.init(allocator);
defer ctx.deinit();

const c = try ctx.compress(data);
defer allocator.free(c);
const d = try ctx.decompress(c);
defer allocator.free(d);
```

## Verify Installation

```bash
zig build                    # Build library
zig build test --summary all # Run all tests
zig build run-all-examples   # Run all 21 examples
zig build check              # Compile tests and examples without running
```

`zig build test` runs the comprehensive test suite verifying full compatibility across all levels, strategies, and historic formats.

If all tests pass, zstd.zig is properly installed.

## Cross-Compilation

Zig makes cross-compilation easy. Build for any target from any host:

```bash
# Build for Linux ARM64 from Windows
zig build -Dtarget=aarch64-linux

# Build for Windows from Linux
zig build -Dtarget=x86_64-windows

# Build for macOS Apple Silicon from Linux
zig build -Dtarget=aarch64-macos

# Build for 32-bit Windows
zig build -Dtarget=x86-windows

# Run tests with emulation for cross targets
zig build test -Dtarget=aarch64-linux --summary all -fqemu
```

Validated targets:

| Platform | x86_64 (64-bit) | aarch64 (ARM64) | x86 (32-bit) |
|----------|-----------------|-----------------|--------------|
| **Linux** | Yes | Yes (via QEMU) | Yes |
| **Windows** | Yes | Yes | Yes |
| **macOS** | Yes (via aarch64 runner) | Yes (Apple Silicon) | No |
