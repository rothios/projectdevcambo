import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import {
  createMember,
  getAllMembers,
  getMemberByEmail,
  getMemberByAccessKey,
  deleteMember,
  updateMemberExpiry,
  createServer,
  getAllServers,
  getServerById,
  updateServer,
  deleteServer,
} from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  members: router({
    list: protectedProcedure.query(async () => {
      return await getAllMembers();
    }),

    invite: protectedProcedure
      .input(
        z.object({
          email: z.string().email(),
          expiryDays: z.number().int().positive(),
        })
      )
      .mutation(async ({ input }) => {
        // Check if member already exists
        const existing = await getMemberByEmail(input.email);
        if (existing) {
          throw new Error("Member already exists");
        }

        // Generate access key
        const randomDigits = Math.floor(10000 + Math.random() * 90000);
        const accessKey = `ROYAL-${randomDigits}`;

        const memberId = `member_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const expiryTime = Date.now() + input.expiryDays * 86400000;

        await createMember({
          id: memberId,
          email: input.email,
          accessKey,
          expiry: expiryTime,
          role: "member",
        });

        return { accessKey, memberId };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ input }) => {
        await deleteMember(input.id);
        return { success: true };
      }),

    updateExpiry: protectedProcedure
      .input(
        z.object({
          id: z.string(),
          expiryDays: z.number().int().positive(),
        })
      )
      .mutation(async ({ input }) => {
        const expiryTime = Date.now() + input.expiryDays * 86400000;
        await updateMemberExpiry(input.id, expiryTime);
        return { success: true };
      }),
  }),

  servers: router({
    list: protectedProcedure.query(async () => {
      return await getAllServers();
    }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1),
          link: z.string().min(1),
          category: z.string().optional(),
          icon: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const serverId = `server_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await createServer({
          id: serverId,
          name: input.name,
          link: input.link,
          category: input.category,
          icon: input.icon,
          status: "active",
        });
        return { serverId };
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.string(),
          name: z.string().optional(),
          link: z.string().optional(),
          category: z.string().optional(),
          icon: z.string().optional(),
          status: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await updateServer(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ input }) => {
        await deleteServer(input.id);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
