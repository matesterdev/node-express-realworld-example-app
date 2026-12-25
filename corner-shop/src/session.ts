import type { NextFunction, Request, Response } from "express";
import { pool } from "./db.ts";

export interface Customer {
  id: number;
  email: string;
  is_staff: boolean;
}

declare module "express-serve-static-core" {
  interface Request {
    customer: Customer;
  }
}

/** Finds the signed-in customer from the gateway's verified header. */
export async function currentCustomer(request: Request, response: Response, next: NextFunction) {
  const email = request.header("x-verified-email");
  const { rows } = await pool.query<Customer>("SELECT * FROM customers WHERE email = $1", [email]);
  if (rows.length === 0) {
    response.status(401).json({ error: "Sign in first" });
    return;
  }
  request.customer = rows[0];
  next();
}
