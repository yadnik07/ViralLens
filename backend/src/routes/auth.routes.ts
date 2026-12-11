
import { Router, Request, Response } from "express";
import {
  signupUser,
  signinUser,
  AuthError,
} from "../services/auth.service";
import { authenticateToken } from "../middleware/auth.middleware";
import { pool } from "../services/database.service";

const router = Router();

// Signup API
router.post("/signup", async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
    }

    if (!name.trim() || !email.trim() || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Enter valid details. Password must be at least 8 characters.",
      });
    }

    if (name.trim().length > 100 || email.trim().length > 255) {
      return res.status(400).json({
        success: false,
        message: "Name or email is too long.",
      });
    }

    const result = await signupUser(name, email, password);

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      token: result.token,
      user: result.user,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Signup error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create account. Please try again.",
    });
  }
});

// Signin API
router.post("/signin", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const result = await signinUser(email, password);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token: result.token,
      user: result.user,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Signin error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to sign in. Please try again.",
    });
  }
});

// Get logged-in user profile
router.get("/me", authenticateToken, async (_req, res) => {
  try {
    const userId = res.locals.userId as string;

    const result = await pool.query(
      `SELECT id, name, email, created_at
       FROM users
       WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch user profile.",
    });
  }
});

export default router;
