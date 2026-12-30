import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { NextRequest } from "next/server";
import { POST as signIn } from "@/app/api/auth/signin/route";
import { POST as refresh } from "@/app/api/auth/refresh/route";
import { PATCH as changePassword } from "@/app/api/auth/change-password/route";
import { POST as forgotPassword } from "@/app/api/auth/forgot-password/route";
import { POST as resetPassword } from "@/app/api/auth/reset-password/route";
import { GET as me } from "@/app/api/auth/me/route";
import { POST as signOut } from "@/app/api/auth/signout/route";

const originalFetch = globalThis.fetch;
const originalBaseUrl = process.env.FASTAPI_BASE_URL;

const user = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "admin@example.test",
  full_name: "Test Admin",
  role: { id: "admin-role", name: "admin" },
  is_active: true,
  must_change_password: true,
  last_login_at: null,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: null,
};

function response(data: unknown, cookies: string[] = []) {
  const headers = new Headers({ "Content-Type": "application/json" });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(
    JSON.stringify({ success: true, message: "ok", data }),
    { status: 200, headers },
  );
}

function setAuthConfiguration() {
  process.env.FASTAPI_BASE_URL = "http://fastapi.test";
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalBaseUrl === undefined) delete process.env.FASTAPI_BASE_URL;
  else process.env.FASTAPI_BASE_URL = originalBaseUrl;
});

test("signin maps FastAPI user data and forwards every cookie safely", async () => {
  setAuthConfiguration();
  let upstreamBody = "";
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), "http://fastapi.test/auth/login");
    upstreamBody = String(init?.body);
    return response(user, [
      "access_token=access; Path=/; HttpOnly; Secure; SameSite=Lax",
      "refresh_token=refresh; Path=/auth; HttpOnly; Secure; Domain=example.test; SameSite=Lax",
      "csrf_token=csrf; Path=/; Secure; SameSite=Lax",
    ]);
  };

  const request = new NextRequest("http://localhost/api/auth/signin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: user.email, password: "temporary-pass" }),
  });
  const result = await signIn(request);
  const body = await result.json();
  const cookies = result.headers.getSetCookie();

  assert.equal(result.status, 200);
  assert.deepEqual(JSON.parse(upstreamBody), {
    email: user.email,
    password: "temporary-pass",
  });
  assert.deepEqual(body.data.user, {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    role: "admin",
    status: "active",
    is_active: true,
    must_change_password: true,
  });
  assert.equal(cookies.length, 3);
  assert.match(cookies[0], /Path=\/; HttpOnly; Secure; SameSite=Lax/);
  assert.match(
    cookies[1],
    /Path=\/api\/auth; HttpOnly; Secure; Domain=example\.test; SameSite=Lax/,
  );
  assert.match(cookies[2], /csrf_token=csrf; Path=\/;/);
});

test("refresh forwards cookies and CSRF and rewrites refresh-cookie path", async () => {
  setAuthConfiguration();
  let upstreamHeaders: Headers | undefined;
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), "http://fastapi.test/auth/refresh");
    upstreamHeaders = new Headers(init?.headers);
    return response(user, [
      "access_token=new-access; Path=/; HttpOnly",
      "refresh_token=new-refresh; Path=/auth; HttpOnly; SameSite=Lax",
      "csrf_token=new-csrf; Path=/",
    ]);
  };

  const request = new NextRequest("http://localhost/api/auth/refresh", {
    method: "POST",
    headers: {
      Cookie: "access_token=old-access; refresh_token=old-refresh; csrf_token=old-csrf",
      "X-CSRF-Token": "old-csrf",
    },
  });
  const result = await refresh(request);
  const cookies = result.headers.getSetCookie();

  assert.equal(result.status, 200);
  assert.equal(
    upstreamHeaders?.get("cookie"),
    "access_token=old-access; refresh_token=old-refresh; csrf_token=old-csrf",
  );
  assert.equal(upstreamHeaders?.get("x-csrf-token"), "old-csrf");
  assert.equal(cookies.length, 3);
  assert.match(cookies[1], /refresh_token=new-refresh; Path=\/api\/auth; HttpOnly/);
});

test("password change sends snake-case body, CSRF, and clears all cookies", async () => {
  setAuthConfiguration();
  let upstreamBody = "";
  let upstreamHeaders: Headers | undefined;
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), "http://fastapi.test/auth/change-password");
    upstreamBody = String(init?.body);
    upstreamHeaders = new Headers(init?.headers);
    return response(null, [
      "access_token=; Path=/; Max-Age=0; HttpOnly",
      "refresh_token=; Path=/auth; Max-Age=0; HttpOnly",
      "csrf_token=; Path=/; Max-Age=0",
    ]);
  };

  const request = new NextRequest(
    "http://localhost/api/auth/change-password",
    {
      method: "PATCH",
      headers: {
        Cookie: "access_token=access; csrf_token=csrf",
        "X-CSRF-Token": "csrf",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        currentPassword: "temporary-pass",
        newPassword: "new-password",
      }),
    },
  );
  const result = await changePassword(request);
  const cookies = result.headers.getSetCookie();

  assert.equal(result.status, 200);
  assert.deepEqual(JSON.parse(upstreamBody), {
    current_password: "temporary-pass",
    new_password: "new-password",
  });
  assert.equal(upstreamHeaders?.get("x-csrf-token"), "csrf");
  assert.equal(cookies.length, 3);
  assert.match(cookies[1], /refresh_token=; Path=\/api\/auth; Max-Age=0; HttpOnly/);
});

test("a request without session cookies is signed out without calling FastAPI", async () => {
  setAuthConfiguration();
  let upstreamCalls = 0;
  globalThis.fetch = async () => {
    upstreamCalls += 1;
    return Response.json({});
  };

  const current = await me(new NextRequest("http://localhost/api/auth/me"));
  assert.equal(current.status, 401);

  const logout = await signOut(
    new NextRequest("http://localhost/api/auth/signout", { method: "POST" }),
  );
  assert.equal(logout.status, 200);
  assert.equal(upstreamCalls, 0);
});

function forgotPasswordRequest(body: string) {
  return new NextRequest("http://localhost/api/auth/forgot-password", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: "access_token=private",
    },
    body,
  });
}

test("forgot password sends only the email and hides the upstream answer", async () => {
  setAuthConfiguration();
  let init: RequestInit | undefined;
  globalThis.fetch = async (input, options) => {
    assert.equal(String(input), "http://fastapi.test/auth/forgot-password");
    init = options;
    return response(null);
  };

  const result = await forgotPassword(
    forgotPasswordRequest(JSON.stringify({ email: user.email })),
  );

  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { success: true });
  assert.deepEqual(JSON.parse(String(init?.body)), { email: user.email });
  assert.equal(new Headers(init?.headers).get("cookie"), null);
});

test("forgot password reports bad input, limits, and outages", async () => {
  setAuthConfiguration();
  for (const [upstream, expected] of [
    [429, 429],
    [422, 400],
    [500, 502],
  ]) {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ success: false, message: "x" }), {
        status: upstream,
        headers: { "Content-Type": "application/json" },
      });
    const result = await forgotPassword(
      forgotPasswordRequest(JSON.stringify({ email: user.email })),
    );
    assert.equal(result.status, expected);
  }
  for (const body of ["not json", "null", "{}"]) {
    assert.equal((await forgotPassword(forgotPasswordRequest(body))).status, 400);
  }
});

function resetPasswordRequest(newPassword = "new-password") {
  return new NextRequest("http://localhost/api/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: user.email,
      temporaryPassword: "temporary-pass",
      newPassword,
    }),
  });
}

/** Answers login, change-password, login with these statuses, recording each call. */
function mockReset(statuses: number[]) {
  const calls: { path: string; headers: Headers; body: unknown }[] = [];
  globalThis.fetch = async (input, init) => {
    const status = statuses[calls.length];
    calls.push({
      path: new URL(String(input)).pathname,
      headers: new Headers(init?.headers),
      body: JSON.parse(String(init?.body)),
    });
    if (status !== 200) {
      return new Response(JSON.stringify({ success: false }), { status });
    }
    return response({ ...user, must_change_password: calls.length === 1 }, [
      `access_token=access${calls.length}; Path=/; HttpOnly`,
      `refresh_token=refresh${calls.length}; Path=/auth; HttpOnly`,
      `csrf_token=csrf${calls.length}; Path=/`,
    ]);
  };
  return calls;
}

test("reset password changes it and returns only the final session", async () => {
  setAuthConfiguration();
  const calls = mockReset([200, 200, 200]);

  const result = await resetPassword(resetPasswordRequest());
  const cookies = result.headers.getSetCookie();

  assert.equal(result.status, 200);
  assert.equal((await result.json()).data.user.must_change_password, false);
  assert.deepEqual(
    calls.map((call) => call.path),
    ["/auth/login", "/auth/change-password", "/auth/login"],
  );
  assert.equal(
    calls[1].headers.get("cookie"),
    "access_token=access1; csrf_token=csrf1",
  );
  assert.equal(calls[1].headers.get("x-csrf-token"), "csrf1");
  assert.deepEqual(calls[1].body, {
    current_password: "temporary-pass",
    new_password: "new-password",
  });
  assert.equal(cookies.length, 3);
  assert.ok(cookies.every((cookie) => /^\w+=(access|refresh|csrf)3;/.test(cookie)));
});

test("reset password reports each failure without a session", async () => {
  setAuthConfiguration();
  for (const [statuses, expected] of [
    [[401], 401],
    [[429], 429],
    [[200, 400], 400],
    [[200, 500], 502],
  ] as const) {
    mockReset([...statuses]);
    const result = await resetPassword(resetPasswordRequest());
    assert.equal(result.status, expected);
    assert.equal(result.headers.getSetCookie().length, 0);
  }
  // too short: refused before the temporary password is used
  const calls = mockReset([]);
  assert.equal((await resetPassword(resetPasswordRequest("short"))).status, 400);
  assert.equal(calls.length, 0);
});

test("reset password still succeeds when only the last login fails", async () => {
  setAuthConfiguration();
  mockReset([200, 200, 429]);
  const result = await resetPassword(resetPasswordRequest());
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { success: true, data: { user: null } });
});
