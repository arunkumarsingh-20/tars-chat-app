import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { Webhook } from "svix";

const http = httpRouter();

http.route({
  path: "/clerk",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const payloadString = await request.text();
    const headerPayload = request.headers;

    try {
      // We verify the webhook using a secret key (we will get this in the next step)
      const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET!);
      const evt = wh.verify(payloadString, {
        "svix-id": headerPayload.get("svix-id")!,
        "svix-timestamp": headerPayload.get("svix-timestamp")!,
        "svix-signature": headerPayload.get("svix-signature")!,
      }) as any;

      // When a user is created or updated in Clerk, we call our mutation
      if (evt.type === "user.created" || evt.type === "user.updated") {
        const { id, first_name, last_name, email_addresses, image_url } = evt.data;
        const name = `${first_name || ""} ${last_name || ""}`.trim() || "Unknown User";
        const email = email_addresses[0]?.email_address;

        await ctx.runMutation(internal.users.upsertUser, {
          clerkId: id,
          name,
          email,
          imageUrl: image_url,
        });
      }

      return new Response("Webhook processed successfully", { status: 200 });
    } catch (err) {
      console.error("Webhook verification failed:", err);
      return new Response("Webhook Error", { status: 400 });
    }
  }),
});

export default http;