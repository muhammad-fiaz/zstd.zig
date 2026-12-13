const std = @import("std");
const bits = @import("../common/bits.zig");
const errors = @import("../common/errors.zig");
const constants = @import("../common/constants.zig");
const prepared_mod = @import("prepared.zig");

pub const Dictionary = struct {
    data: []u8,
    id: u32,
    allocator: std.mem.Allocator,
    /// Where the match-addressable content begins. For a full dictionary it is
    /// past the entropy tables; for raw content it is zero.
    content_offset: usize = 0,
    /// Entropy tables read from a full dictionary, if it carried any. A frame
    /// compressed against it inherits these, and the dictionary owns them for
    /// as long as it lives.
    entropy: ?prepared_mod.EntropyTables = null,

    pub fn deinit(self: *Dictionary) void {
        if (self.entropy) |*tables| tables.deinit();
        self.allocator.free(self.data);
    }

    pub fn dictId(self: *const Dictionary) u32 {
        return self.id;
    }

    /// The bytes a frame's matches may reach into. For a full dictionary this
    /// excludes the magic, ID and entropy tables: those are not history, and a
    /// distance that pointed into them would not mean the same thing to a
    /// conforming decoder.
    pub fn content(self: *const Dictionary) []const u8 {
        if (self.data.len < 8) return &[_]u8{};
        return self.data[self.content_offset..];
    }

    /// The tables to seed a decoder with, or null when the dictionary carries
    /// none and frames must describe their own.
    pub fn entropyTables(self: *const Dictionary) ?*const prepared_mod.EntropyTables {
        if (self.entropy) |*tables| return tables;
        return null;
    }
};

pub fn loadDictionary(allocator: std.mem.Allocator, data: []const u8) errors.ZstdError!Dictionary {
    const buf = try allocator.alloc(u8, data.len);
    errdefer allocator.free(buf);
    @memcpy(buf, data);
    var result = Dictionary{ .data = buf, .id = 0, .allocator = allocator };
    if (data.len >= 8 and bits.readLe32(data[0..4]) == constants.magic_dictionary) {
        result.id = bits.readLe32(data[4..8]);
        // Try the full-dictionary layout first: its tables say where the
        // content starts. A buffer whose body does not parse is the
        // magic-plus-content form, whose content starts right after the ID.
        if (try prepared_mod.parseDictionaryTables(allocator, data)) |parsed| {
            result.entropy = parsed.tables;
            result.content_offset = parsed.content_offset;
        } else {
            result.content_offset = 8;
        }
    }
    return result;
}

pub fn createDictionaryFromData(allocator: std.mem.Allocator, data: []const u8, dictId: u32) errors.ZstdError!Dictionary {
    var buf = try allocator.alloc(u8, data.len + 8);
    bits.writeLe32(buf[0..4], constants.magic_dictionary);
    bits.writeLe32(buf[4..8], dictId);
    @memcpy(buf[8..], data);
    return Dictionary{ .data = buf, .id = dictId, .allocator = allocator, .content_offset = 8 };
}

const testing = std.testing;

test "Dictionary load and dictId" {
    const alloc = testing.allocator;
    const raw = "test dictionary data";
    var dict = try loadDictionary(alloc, raw);
    defer dict.deinit();
    try testing.expectEqual(@as(u32, 0), dict.dictId());
}

test "createDictionaryFromData" {
    const alloc = testing.allocator;
    var dict = try createDictionaryFromData(alloc, "dict content", 42);
    defer dict.deinit();
    try testing.expectEqual(@as(u32, 42), dict.dictId());
    try testing.expect(dict.data.len > 8);
}

test "Dictionary content with magic" {
    const alloc = testing.allocator;
    var dict = try createDictionaryFromData(alloc, "content test", 99);
    defer dict.deinit();
    const content = dict.content();
    try testing.expectEqual(@as(usize, 12), content.len);
}

test "Dictionary content without magic" {
    const alloc = testing.allocator;
    var dict = try loadDictionary(alloc, "no magic");
    defer dict.deinit();
    const content = dict.content();
    try testing.expectEqual(@as(usize, 8), content.len);
}

test "Dictionary content too small" {
    const alloc = testing.allocator;
    var dict = try loadDictionary(alloc, "ab");
    defer dict.deinit();
    const content = dict.content();
    try testing.expectEqual(@as(usize, 0), content.len);
}
