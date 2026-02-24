import { internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { mutation } from "./_generated/server"; // MAKE SURE to import mutation
import { query } from "./_generated/server";

// internalMutation means this function can ONLY be called by our own backend server, 
// not directly from the frontend React code. This keeps our database secure.
export const upsertUser = internalMutation({
  args: {
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    imageUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // 1. Check if the user already exists in our database
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .unique();

    if (existingUser) {
      // 2. If they exist, update their info (maybe they changed their profile picture)
      await ctx.db.patch(existingUser._id, {
        name: args.name,
        email: args.email,
        imageUrl: args.imageUrl,
      });
    } else {
      // 3. If they don't exist, create a new user record
      await ctx.db.insert("users", {
        clerkId: args.clerkId,
        name: args.name,
        email: args.email,
        imageUrl: args.imageUrl,
        isOnline: true,
      });
    }
  },
});


// This query fetches all users EXCLUDING the currently logged-in user
export const getUsers = query({
  args: {},
  handler: async (ctx) => {
    // 1. Get the identity of the person making the request
    const identity = await ctx.auth.getUserIdentity();
    
    // If they aren't logged in, return an empty array
    if (!identity) {
      return [];
    }

    // 2. Fetch all users from the database
    const users = await ctx.db.query("users").collect();

    // 3. Filter out the currently logged-in user (identity.subject is their Clerk ID)
    return users.filter((user) => user.clerkId !== identity.subject);
  },
});

// convex/users.ts

// ... your existing getUsers query stays here ...

// NEW: Mutation to update online status
export const updateStatus = mutation({
  args: { isOnline: v.boolean() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;

    // Find the current user in the database
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    // If we found them, update their isOnline status
    if (user) {
      await ctx.db.patch(user._id, { isOnline: args.isOnline });
    }
  },
});