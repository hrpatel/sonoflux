#!/usr/bin/env python3
"""
get_refresh_token.py  —  run this ONCE locally to get your refresh token.

Steps:
  1. Go to https://developer.spotify.com/dashboard and create an app
  2. Add http://localhost:8888/callback as a Redirect URI in the app settings
  3. Copy your Client ID and Client Secret into this script or set as env vars
  4. Run: python scripts/get_refresh_token.py
  5. A browser window opens — log in and approve
  6. Copy the printed refresh token into GitHub Actions Secrets as SPOTIFY_REFRESH_TOKEN

You only need to run this once. The refresh token does not expire unless you
revoke it or change your Spotify password.
"""

import http.server
import os
import secrets
import threading
import urllib.parse
import webbrowser

import requests

# ── Fill these in or set as environment variables ────────────────────────────
CLIENT_ID     = os.environ.get("SPOTIFY_CLIENT_ID",     "YOUR_CLIENT_ID_HERE")
CLIENT_SECRET = os.environ.get("SPOTIFY_CLIENT_SECRET", "YOUR_CLIENT_SECRET_HERE")
REDIRECT_URI  = "http://localhost:8888/callback"

# Scopes needed to read playlist tracks
SCOPES = "playlist-read-private playlist-read-collaborative"

# ─── Local callback server ────────────────────────────────────────────────────

auth_code = None
expected_state = None

class CallbackHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        global auth_code
        parsed = urllib.parse.urlparse(self.path)
        params = urllib.parse.parse_qs(parsed.query)
        state = params.get("state", [None])[0]

        if "code" in params and state == expected_state:
            auth_code = params["code"][0]
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.end_headers()
            self.wfile.write(b"<h2>Success! You can close this tab.</h2>")
        elif "error" in params:
            error = params.get("error", ["unknown"])[0]
            self.send_response(400)
            self.end_headers()
            self.wfile.write(f"<h2>Error: {error}</h2>".encode())
        else:
            self.send_response(400)
            self.end_headers()
            self.wfile.write(b"<h2>Error: invalid state parameter.</h2>")

        # Signal the server to shut down after handling the request
        threading.Thread(target=self.server.shutdown).start()

    def log_message(self, *args):
        pass  # Suppress access logs


def main():
    if CLIENT_ID == "YOUR_CLIENT_ID_HERE":
        print("ERROR: Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET before running.")
        return

    # Build the Spotify auth URL
    global expected_state
    state = secrets.token_urlsafe(16)
    expected_state = state
    auth_url = (
        "https://accounts.spotify.com/authorize?"
        + urllib.parse.urlencode({
            "response_type": "code",
            "client_id":     CLIENT_ID,
            "scope":         SCOPES,
            "redirect_uri":  REDIRECT_URI,
            "state":         state,
        })
    )

    print("Opening browser for Spotify login...")
    print(f"If it doesn't open automatically, visit:\n{auth_url}\n")
    webbrowser.open(auth_url)

    # Start local server to catch the callback
    server = http.server.HTTPServer(("localhost", 8888), CallbackHandler)
    server.serve_forever()

    if not auth_code:
        print("ERROR: No auth code received.")
        return

    # Exchange auth code for tokens
    resp = requests.post(
        "https://accounts.spotify.com/api/token",
        data={
            "grant_type":   "authorization_code",
            "code":         auth_code,
            "redirect_uri": REDIRECT_URI,
        },
        auth=(CLIENT_ID, CLIENT_SECRET),
    )
    resp.raise_for_status()
    tokens = resp.json()

    print("\n── Success! ──────────────────────────────────────────────────")
    print(f"Access token (expires in 1hr, ignore this):")
    print(f"  {tokens['access_token'][:40]}...")
    print(f"\nRefresh token (save this as a GitHub Secret):")
    print(f"  {tokens['refresh_token']}")
    print("\nAdd to GitHub Secrets as: SPOTIFY_REFRESH_TOKEN")
    print("─────────────────────────────────────────────────────────────")


if __name__ == "__main__":
    main()
