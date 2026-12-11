
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "./database.service";

interface User {
  id: string;
  name: string;
  email: string;
  created_at: Date;
}

export class AuthError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

function generateToken(userId: string): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET missing in backend .env");
  }

  return jwt.sign({ userId }, secret, { expiresIn: "7d" });
}

export async function signupUser(
  name: string,
  email: string,
  password: string
) {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [normalizedEmail]
  );

  if (existingUser.rows.length > 0) {
    throw new AuthError("Email is already registered.", 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const result = await pool.query<User>(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name.trim(), normalizedEmail, passwordHash]
    );

    const user = result.rows[0];

    return {
      user,
      token: generateToken(user.id),
    };
  } catch (error: unknown) {
    // Handles two simultaneous registrations with the same email.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new AuthError("Email is already registered.", 409);
    }

    throw error;
  }
}

export async function signinUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const result = await pool.query<User & { password_hash: string }>(
    `SELECT id, name, email, password_hash, created_at
     FROM users
     WHERE email = $1`,
    [normalizedEmail]
  );

  if (result.rows.length === 0) {
    throw new AuthError("Invalid email or password.", 401);
  }

  const user = result.rows[0];

  const passwordMatches = await bcrypt.compare(
    password,
    user.password_hash
  );

  if (!passwordMatches) {
    throw new AuthError("Invalid email or password.", 401);
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      created_at: user.created_at,
    },
    token: generateToken(user.id),
  };
}
