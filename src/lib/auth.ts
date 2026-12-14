import { NextAuthOptions, getServerSession } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { connectToDatabase } from './mongodb';
import { User } from '@/models/User';

function getAdminEmailsList(): string[] {
  const raw = process.env.ADMIN_EMAILS || '';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isConfiguredAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return getAdminEmailsList().includes(email.trim().toLowerCase());
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
  ],
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async signIn({ user }) {
      if (!user.email) return false;
      try {
        await connectToDatabase();
        const emailLower = user.email.toLowerCase();
        const shouldBeAdmin = isConfiguredAdminEmail(emailLower);

        const existing = await User.findOne({ email: emailLower });
        if (!existing) {
          await User.create({
            email: emailLower,
            name: user.name || emailLower.split('@')[0],
            image: user.image || '',
            role: shouldBeAdmin ? 'admin' : 'user',
            lastLoginAt: new Date(),
          });
        } else {
          existing.name = user.name || existing.name;
          existing.image = user.image || existing.image;
          existing.lastLoginAt = new Date();
          if (shouldBeAdmin && existing.role !== 'admin') {
            existing.role = 'admin';
          }
          await existing.save();
        }
        return true;
      } catch (err) {
        console.error('NextAuth signIn DB error:', err);
        return false;
      }
    },
    async jwt({ token, user }) {
      const emailToCheck = (user?.email || token.email)?.toLowerCase();
      if (emailToCheck) {
        try {
          await connectToDatabase();
          const dbUser = await User.findOne({ email: emailToCheck }).lean();
          if (dbUser) {
            token.userId = String(dbUser._id);
            token.role =
              isConfiguredAdminEmail(emailToCheck) || dbUser.role === 'admin'
                ? 'admin'
                : 'user';
            token.name = dbUser.name;
            token.picture = dbUser.image || token.picture;
          }
        } catch (err) {
          console.error('NextAuth jwt DB sync error:', err);
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.userId as string) || '';
        session.user.role = (token.role as 'user' | 'admin') || 'user';
      }
      return session;
    },
  },
};

export async function getServerAuthSession() {
  return getServerSession(authOptions);
}

export async function getCurrentDbUser() {
  const session = await getServerAuthSession();
  if (!session?.user?.email) return null;

  await connectToDatabase();
  const dbUser = await User.findOne({ email: session.user.email.toLowerCase() }).lean();
  if (!dbUser) return null;

  const isAdmin =
    isConfiguredAdminEmail(dbUser.email) || dbUser.role === 'admin';

  return {
    id: String(dbUser._id),
    email: dbUser.email,
    name: dbUser.name,
    image: dbUser.image || '',
    role: (isAdmin ? 'admin' : 'user') as 'admin' | 'user',
  };
}
