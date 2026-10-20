const assert = require("node:assert/strict");
const { ConnectLifeClient } = require("./lib/connectlife-client-v011");

const silentLog = {
    debug() {},
    info() {},
    warn() {},
    error() {},
};

function createClient(options = {}) {
    return new ConnectLifeClient({
        login: "test",
        password: "test",
        log: silentLog,
        ...options,
    });
}

describe("ConnectLifeClient request metadata", () => {
    it("creates a unique 32-character randStr for every request", () => {
        const client = createClient();
        const first = client.getCommonRequestData();
        const second = client.getCommonRequestData();

        assert.match(first.randStr, /^[a-f0-9]{32}$/);
        assert.match(second.randStr, /^[a-f0-9]{32}$/);
        assert.notEqual(first.randStr, second.randStr);
        assert.ok(Number(second.timeStamp) > Number(first.timeStamp));
    });

    it("recognizes Gigya rate-limit responses", () => {
        const client = createClient();

        assert.equal(client.isRateLimitError(new Error("Api rate limit exceeded")), true);
        assert.equal(client.isRateLimitError(new Error("Gigya error 403048")), true);
        assert.equal(client.isRateLimitError(new Error("Invalid password")), false);
    });

    it("captures OAuth refresh-token metadata", () => {
        const client = createClient();
        const refreshExpiry = Date.now() + 24 * 60 * 60 * 1000;

        client.oauthTokenUrl = "https://example.invalid/oauth/token";
        client.oauthClientData = {
            client_id: "client",
            client_secret: "secret",
            redirect_uri: "https://example.invalid/redirect",
        };
        client.captureTokenResponse({
            access_token: "access",
            expires_in: 3600,
            refresh_token: "refresh",
            refreshTokenExpiredTime: refreshExpiry,
        });

        assert.equal(client.refreshToken, "refresh");
        assert.equal(client.refreshTokenValidUntil, refreshExpiry);
        assert.equal(client.canRefreshAccessToken(), true);
        assert.ok(client.accessTokenHardValidUntil > Date.now());
    });

    it("keeps using an access token that is still valid during login backoff", async () => {
        const client = createClient();
        client.accessToken = "access";
        client.accessTokenHardValidUntil = Date.now() + 10 * 60 * 1000;

        const result = await client.handleRateLimit(new Error("Api rate limit exceeded"));

        assert.equal(result, "access");
        assert.ok(client.loginBlockedUntil > Date.now());
        assert.ok(client.tokenValidUntil > Date.now());
    });

    it("returns retry metadata immediately instead of blocking adapter startup", async () => {
        const client = createClient();
        client.loginBackoffMs = 1234;

        await assert.rejects(
            () => client.handleRateLimit(new Error("Api rate limit exceeded")),
            error => {
                assert.equal(error.isRateLimit, true);
                assert.equal(error.retryAfterMs, 1234);
                assert.ok(error.retryAt > Date.now());
                return true;
            },
        );

        assert.ok(client.loginBlockedUntil > Date.now());
    });

    it("does not contact the login endpoint again while the backoff is active", async () => {
        const client = createClient();
        client.loginBlockedUntil = Date.now() + 5000;

        await assert.rejects(
            () => client.obtainToken(false),
            error => {
                assert.equal(error.isRateLimit, true);
                assert.ok(error.retryAfterMs > 0);
                assert.ok(error.retryAfterMs <= 5000);
                return true;
            },
        );
    });

    it("does not send a shared gmid to Gigya", async () => {
        const client = createClient();
        const responses = {
            "accounts.login": { UID: "uid", sessionInfo: { cookieValue: "cookie" } },
            "accounts.getJWT": { id_token: "jwt" },
            "oauth/authorize": { code: "code" },
            "oauth/token": { access_token: "access", expires_in: 3600 },
        };
        const gigyaBodies = [];
        client.http = {
            async post(url, body) {
                if (url.includes("gigya.com")) {
                    gigyaBodies.push(new URLSearchParams(body));
                }
                const key = Object.keys(responses).find(path => url.endsWith(path));
                return { data: responses[key] };
            },
        };

        assert.equal(await client.ensureToken(), "access");
        assert.equal(gigyaBodies.length, 2);
        for (const body of gigyaBodies) {
            assert.equal(body.has("gmid"), false);
        }
    });

    it("uses the adapter-provided timer for short retry delays", async () => {
        let scheduledDelay = 0;
        const client = createClient({
            scheduleTimeout(callback, milliseconds) {
                scheduledDelay = milliseconds;
                callback();
            },
        });

        await client.wait(100);
        assert.equal(scheduledDelay, 100);
    });
    it("exports and restores the login session across restarts", async () => {
        const first = createClient();
        first.oauthTokenUrl = "https://example.invalid/oauth/token";
        first.oauthClientData = { client_id: "client", client_secret: "secret", redirect_uri: "https://x.invalid" };
        first.accessToken = "access";
        first.accessTokenHardValidUntil = Date.now() + 60 * 60 * 1000;
        first.tokenValidUntil = Date.now() + 50 * 60 * 1000;
        first.refreshToken = "refresh";
        first.refreshTokenValidUntil = Date.now() + 24 * 60 * 60 * 1000;

        const stored = JSON.parse(JSON.stringify(first.exportSession()));
        const second = createClient();

        assert.equal(second.importSession(stored), true);
        assert.equal(second.accessToken, "access");
        assert.equal(second.refreshToken, "refresh");
        assert.equal(second.canRefreshAccessToken(), true);
        assert.equal(await second.ensureToken(), "access");
    });

    it("uses a restored refresh token instead of a full account login", async () => {
        const client = createClient();
        client.importSession({
            version: 1,
            accessToken: "expired",
            accessTokenHardValidUntil: Date.now() - 1000,
            tokenValidUntil: Date.now() - 1000,
            refreshToken: "refresh",
            refreshTokenValidUntil: Date.now() + 60 * 60 * 1000,
            oauthTokenUrl: "https://example.invalid/oauth/token",
            oauthClientData: { client_id: "client", client_secret: "secret", redirect_uri: "https://x.invalid" },
        });

        const requests = [];
        client.http.post = async (url, body) => {
            requests.push({ url, body: String(body) });
            return { data: { access_token: "fresh", expires_in: 3600, refresh_token: "refresh2" } };
        };
        const sessions = [];
        client.onSessionChange = session => sessions.push(session);

        assert.equal(client.accessToken, null);
        assert.equal(await client.ensureToken(), "fresh");
        assert.equal(requests.length, 1);
        assert.match(requests[0].body, /grant_type=refresh_token/);
        assert.ok(!requests.some(request => request.url.includes("gigya")));
        assert.equal(sessions.at(-1).accessToken, "fresh");
        assert.equal(sessions.at(-1).refreshToken, "refresh2");
    });

    it("restores an active login backoff and ignores expired session data", async () => {
        const client = createClient();
        const restored = client.importSession({
            version: 1,
            accessToken: "old",
            accessTokenHardValidUntil: Date.now() - 1000,
            refreshToken: "old-refresh",
            refreshTokenValidUntil: Date.now() - 1000,
            oauthTokenUrl: "https://example.invalid/oauth/token",
            oauthClientData: { client_id: "client" },
            loginBlockedUntil: Date.now() + 10 * 60 * 1000,
            loginBackoffMs: 20 * 60 * 1000,
        });

        assert.equal(restored, true);
        assert.equal(client.accessToken, null);
        assert.equal(client.refreshToken, null);
        assert.equal(client.loginBackoffMs, 20 * 60 * 1000);
        await assert.rejects(() => client.ensureToken(), error => error.isRateLimit === true);
        assert.equal(createClient().importSession({ version: 99 }), false);
    });
});
