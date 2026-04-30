import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User } from '@/types';
import { NextRequest } from 'next/server';

const JWT_SECRET = process.env.JWT_SECRET || 'starlit-secret-change-me';

export const USERS: Array<{ id: string; name: string; passwordHash: string }> = [];

function getUsers() {
  if (USERS.length === 0) {
    const u1name = process.env.USER1_NAME || 'user1';
    const u1pass = process.env.USER1_PASSWORD || 'password1';
    const u2name = process.env.USER2_NAME || 'user2';
    const u2pass = process.env.USER2_PASSWORD || 'password2';

    USERS.push(
      { id: '1', name: u1name, passwordHash: bcrypt.hashSync(u1pass, 10) },
      { id: '2', name: u2name, passwordHash: bcrypt.hashSync(u2pass, 10) }
    );
  }
  return USERS;
}

export function authenticateUser(name: string, password: string): User | null {
  const users = getUsers();
  const user = users.find((u) => u.name.toLowerCase().trim() === name.toLowerCase().trim());
  if (!user) return null;
  if (!bcrypt.compareSync(password, user.passwordHash)) return null;
  return { id: user.id, name: user.name };
}

export function createToken(user: User): string {
  return jwt.sign({ id: user.id, name: user.name }, JWT_SECRET, { expiresIn: '30d' });
}

export function verifyToken(token: string): User | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { id: string; name: string };
    return { id: payload.id, name: payload.name };
  } catch {
    return null;
  }
}

/** Extract and verify token from a Next.js API request (cookie or Authorization header) */
export function getAuthUser(req: NextRequest): User | null {
  const token =
    req.cookies.get('starlit-token')?.value ||
    req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return null;
  return verifyToken(token);
}
