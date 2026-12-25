import { createClient } from "@supabase/supabase-js";
import { createBrowserClient, createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAnonKey, supabaseUrl } from "./config";

const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY || "";

export { isSupabaseConfigured } from "./config";

// createClient throws on an empty URL, which breaks `next build` when every
// route module is loaded. qc-api runs without Supabase, so fall back to an
// unreachable host; routes still check isSupabaseConfigured before any call.
const clientUrl = supabaseUrl || "https://supabase-not-configured.invalid";
const clientAnonKey = supabaseAnonKey || "not-configured";

export const supabase = createClient(clientUrl, clientAnonKey);

export const supabaseAdmin = supabaseServiceKey && supabaseUrl
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : supabase;

// server client — dùng trong API route khi cần đọc/ghi cookie
export function createSupabaseServerClient(
  req: NextRequest,
  res: NextResponse,
) {
  return createServerClient(clientUrl, clientAnonKey, {
    cookieOptions: {
      httpOnly: true,
      // secure: process.env.NODE_ENV === "production",
      secure: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365, // 1 năm
      path: "/",
    },
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value, options }) => {
          res.cookies.set(name, value, {
            ...options,
            httpOnly: true, // override với các giá trị bảo mật
            secure: true,
            sameSite: "lax",
            path: "/",
          });
        });
      },
    },
  });
}

// browser
export const supabaseBrowser = createBrowserClient(
  clientUrl,
  clientAnonKey,
);
