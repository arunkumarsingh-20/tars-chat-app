// convex/messages.ts
import { query, mutation } from "./_generated/server";
import { v } from "convex/values";


// ================= LIST MESSAGES =================
export const list = query({
  args: { conversationId: v.optional(v.id("conversations")) },
  handler: async (ctx, args) => {
    if (!args.conversationId) return [];

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", args.conversationId!)
      )
      .collect();

    // attach sender info
    return await Promise.all(
      messages.map(async (msg) => {
        const user = await ctx.db
          .query("users")
          .withIndex("by_clerk_id", (q) =>
            q.eq("clerkId", msg.sender)
          )
          .unique();

        return {
          ...msg,
          senderName: user?.name,
          senderImage: user?.imageUrl,
        };
      })
    );
  },
});


// ================= SEND MESSAGE =================
export const send = mutation({
  args: {
    conversationId: v.id("conversations"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      sender: identity.subject,
      content: args.content,
      isRead: false,
    });
  },
});


// ================= MARK AS READ =================
export const markAsRead = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;

    const unreadMessages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .filter((q) => q.neq(q.field("isRead"), true))
      .collect();

    for (const msg of unreadMessages) {
      if (msg.sender !== identity.subject) {
        await ctx.db.patch(msg._id, { isRead: true });
      }
    }
  },
});


// ================= UNREAD COUNTS (FIXED) =================
export const getUnreadCounts = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return {};

    const me = identity.subject;
    const unreadCounts: Record<string, number> = {};

    // fetch all conversations
    const allConversations = await ctx.db
      .query("conversations")
      .collect();

    // keep only conversations where I am participant
    const myConversations = allConversations.filter((c) =>
      c.participants.includes(me)
    );

    for (const convo of myConversations) {
      const unreadMsgs = await ctx.db
        .query("messages")
        .withIndex("by_conversation", (q) =>
          q.eq("conversationId", convo._id)
        )
        .filter((q) => q.neq(q.field("isRead"), true))
        .collect();

      const count = unreadMsgs.filter(
        (m) => m.sender !== me
      ).length;

      if (count > 0) {
        // ✅ NEW: Check if this is a group chat or a DM
        // (Assuming your group schema uses 'isGroup' or 'groupName')
        if (convo.isGroup || convo.groupName) {
          // For groups: map the count to the conversation ID
          unreadCounts[convo._id] = count;
        } else {
          // For DMs: map the count to the other user's ID
          const otherUserId = convo.participants.find(
            (id) => id !== me
          );

          if (otherUserId) {
            unreadCounts[otherUserId] = count;
          }
        }
      }
    }

    return unreadCounts;
  },
});


// ================= SOFT DELETE =================
export const softDelete = mutation({
  args: { messageId: v.id("messages") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const msg = await ctx.db.get(args.messageId);
    if (!msg) throw new Error("Message not found");

    // if (msg.sender !== identity.subject) {
    //   throw new Error("You can only delete your own messages!");
    // }

    await ctx.db.patch(args.messageId, {
      isDeleted: true,
    });
  },
});


// ================= TOGGLE REACTION =================
export const toggleReaction = mutation({
  args: {
    messageId: v.id("messages"),
    emoji: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const msg = await ctx.db.get(args.messageId);
    if (!msg) throw new Error("Message not found");

    const userId = identity.subject;
    const currentReactions = msg.reactions || [];

    const existingIndex = currentReactions.findIndex(
      (r) => r.emoji === args.emoji && r.userId === userId
    );

    let newReactions;

    if (existingIndex !== -1) {
      newReactions = currentReactions.filter(
        (_, idx) => idx !== existingIndex
      );
    } else {
      newReactions = [
        ...currentReactions,
        { emoji: args.emoji, userId },
      ];
    }

    await ctx.db.patch(args.messageId, {
      reactions: newReactions,
    });
  },
});