// convex/schema.ts
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ================= USERS =================
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    imageUrl: v.optional(v.string()),
    isOnline: v.optional(v.boolean()),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_email", ["email"]),

  // ================= CONVERSATIONS =================
  conversations: defineTable({
    // ✅ Single source of truth
    participants: v.array(v.string()), // Clerk IDs

    // group or 1-to-1
    isGroup: v.boolean(),

    // only used when isGroup = true
    groupName: v.optional(v.string()),

    typingUser: v.optional(v.string()),
  })
    // allows fast "my chats" query
    .index("by_participants", ["participants"]),

  // ================= MESSAGES =================
  messages: defineTable({
    conversationId: v.id("conversations"),
    sender: v.string(),
    content: v.string(),

    isRead: v.optional(v.boolean()),
    isDeleted: v.optional(v.boolean()),

    reactions: v.optional(
      v.array(
        v.object({
          emoji: v.string(),
          userId: v.string(),
        })
      )
    ),
  }).index("by_conversation", ["conversationId"]),
});