// convex/conversations.ts
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";


// ================= CREATE GROUP =================
export const createGroup = mutation({
  args: {
    name: v.string(),
    participants: v.array(v.string()),
  },

  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // include creator
    const allParticipants = Array.from(
      new Set([...args.participants, identity.subject])
    );

    if (allParticipants.length < 3) {
      throw new Error(
        "Group chats must have at least 3 participants."
      );
    }

    const newGroupId = await ctx.db.insert("conversations", {
      participants: allParticipants,
      isGroup: true,
      groupName: args.name,
    });

    return newGroupId;
  },
});


// ================= CREATE OR GET DM =================
export const createOrGet = mutation({
  args: { otherUserId: v.string() },

  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const me = identity.subject;
    const them = args.otherUserId;

    // sort ensures A+B === B+A
    const participants = [me, them].sort();

    // find existing DM
    const existing = await ctx.db
      .query("conversations")
      .withIndex("by_participants", (q) =>
        q.eq("participants", participants)
      )
      .first();

    if (existing) return existing._id;

    // create new DM
    return await ctx.db.insert("conversations", {
      participants,
      isGroup: false,
    });
  },
});


// ================= GET CONVERSATION =================
export const get = query({
  args: { conversationId: v.id("conversations") },

  handler: async (ctx, args) => {
    return await ctx.db.get(args.conversationId);
  },
});


// ================= SET TYPING =================
export const setTyping = mutation({
  args: {
    conversationId: v.id("conversations"),
    typingUser: v.optional(v.string()),
  },

  handler: async (ctx, args) => {
    await ctx.db.patch(args.conversationId, {
      typingUser: args.typingUser,
    });
  },
});

// Add this near your other queries in convex/conversations.ts
export const getMyGroups = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    // Fetch all group conversations
    const groups = await ctx.db
      .query("conversations")
      .filter((q) => q.eq(q.field("isGroup"), true))
      .collect();

    // Only return the ones where you are a participant
    return groups.filter((g) => g.participants?.includes(identity.subject));
  },
});