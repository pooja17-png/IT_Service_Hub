"""Demo-seed script for the IT Service Hub backend.

Populates a *running* FastAPI server with realistic, demo-ready content by
calling its public REST API as an admin. It seeds taxonomy (categories + tags),
knowledge-base articles, training videos, newsletters, and IT alerts, publishes
each item, creates a regular demo user, and finally triggers an AI reindex so
the assistant/search have a populated vector store.

The bodies are written to be substantive (multiple real paragraphs of useful IT
self-service content) because the AI engine indexes the `body` field.

The script is idempotent. Taxonomy creates tolerate HTTP 409 (already exists).
The content endpoints (knowledge/videos/newsletters/alerts) do NOT enforce
title uniqueness, so before creating each item the script lists what already
exists and only creates titles that are missing, then (re)publishes matches.
This makes re-running safe without producing duplicates. Write requests are
paced and retried on HTTP 429 (rate limit).

How to run
----------
The server must already be LIVE at http://127.0.0.1:8000. Then:

    d:\\IT_Service_Hub\\backend\\.venv\\Scripts\\python.exe \\
        d:\\IT_Service_Hub\\backend\\scripts\\seed_demo.py

Flags:
    --dedupe   Before seeding, collapse any duplicate content down to a single
               (published) item per title. Use this once to repair a store that
               accumulated duplicates from an interrupted or repeated run.

Optionally override behaviour via env vars:
    SEED_BASE_URL, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD,
    SEED_TIMEOUT, SEED_REQUEST_DELAY, SEED_MAX_RETRIES
"""

from __future__ import annotations

import json
import os
import sys
import time
from typing import Any, Iterable

import requests

# Ensure UTF-8 output so progress glyphs (✓) print on Windows consoles (cp1252).
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
    except (AttributeError, ValueError):
        pass

BASE_URL = os.environ.get("SEED_BASE_URL", "http://127.0.0.1:8000/api/v1")
ADMIN_EMAIL = os.environ.get("SEED_ADMIN_EMAIL", "admin@itservicehub.dev")
ADMIN_PASSWORD = os.environ.get("SEED_ADMIN_PASSWORD", "Admin!2345Demo")

TIMEOUT = int(os.environ.get("SEED_TIMEOUT", "120"))
# The server rate-limits writes, so pace requests and back off on HTTP 429.
REQUEST_DELAY = float(os.environ.get("SEED_REQUEST_DELAY", "0.6"))
MAX_RETRIES = int(os.environ.get("SEED_MAX_RETRIES", "6"))


# --------------------------------------------------------------------------- #
# HTTP helper
# --------------------------------------------------------------------------- #
class ApiError(RuntimeError):
    """Raised when the API returns an unexpected status code."""

    def __init__(self, method: str, path: str, status: int, body: Any):
        self.method = method
        self.path = path
        self.status = status
        self.body = body
        super().__init__(
            f"{method} {path} -> {status}\n"
            f"{json.dumps(body, indent=2, ensure_ascii=False) if isinstance(body, (dict, list)) else body}"
        )


def api(
    method: str,
    path: str,
    token: str | None = None,
    json_body: Any | None = None,
    ok: Iterable[int] = (200, 201),
) -> Any:
    """Call the API, unwrap the {"success":..,"data":..} envelope, and return data.

    Raises ApiError (with the response body) on any status not in `ok`.
    Returns the tuple (status_code, data) is NOT used; callers that need to
    branch on 409 should use `api_raw` instead.
    """
    status, data = api_raw(method, path, token, json_body)
    if status not in ok:
        raise ApiError(method, path, status, data)
    return data


def api_raw(
    method: str,
    path: str,
    token: str | None = None,
    json_body: Any | None = None,
) -> tuple[int, Any]:
    """Like `api` but returns (status_code, unwrapped_data_or_body) without raising.

    Useful for tolerating 409 (already exists) at call sites.
    """
    url = f"{BASE_URL}{path}"
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"

    # Gentle pacing plus exponential backoff on 429 to respect the write limiter.
    resp = None
    for attempt in range(MAX_RETRIES):
        if REQUEST_DELAY:
            time.sleep(REQUEST_DELAY)
        resp = requests.request(
            method, url, headers=headers, json=json_body, timeout=TIMEOUT
        )
        if resp.status_code != 429:
            break
        wait = float(resp.headers.get("Retry-After", 0) or 0) or min(2 ** attempt, 30)
        print(f"    (rate limited, retrying in {wait:.0f}s)")
        time.sleep(wait)

    assert resp is not None
    try:
        payload = resp.json()
    except ValueError:
        return resp.status_code, resp.text

    # Unwrap the standard envelope when present.
    if isinstance(payload, dict) and "data" in payload and payload.get("success") is True:
        return resp.status_code, payload["data"]
    # Error envelope: surface the error object (has .details) for diagnostics.
    if isinstance(payload, dict) and payload.get("success") is False:
        return resp.status_code, payload.get("error", payload)
    return resp.status_code, payload


def login() -> str:
    status, data = api_raw(
        "POST",
        "/auth/login",
        json_body={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
    )
    if status != 200 or not isinstance(data, dict) or "access_token" not in data:
        raise ApiError("POST", "/auth/login", status, data)
    return data["access_token"]


# --------------------------------------------------------------------------- #
# Seed data
# --------------------------------------------------------------------------- #
CATEGORIES = [
    {"slug": "access-accounts", "name": "Access & Accounts",
     "description": "Passwords, sign-in, single sign-on, and account recovery."},
    {"slug": "network-vpn", "name": "Network / VPN",
     "description": "Corporate VPN, remote access, Wi-Fi, and connectivity."},
    {"slug": "security", "name": "Security",
     "description": "MFA, phishing, and keeping your account and data safe."},
    {"slug": "email", "name": "Email",
     "description": "Outlook, mailboxes, signatures, and mail troubleshooting."},
    {"slug": "software", "name": "Software",
     "description": "Requesting, installing, and managing approved applications."},
    {"slug": "hardware", "name": "Hardware",
     "description": "Laptops, printers, and physical device support."},
    {"slug": "productivity", "name": "Productivity",
     "description": "Getting more done with Teams, Outlook, and collaboration tools."},
    {"slug": "announcements", "name": "Announcements",
     "description": "Platform news, feature launches, and general updates."},
]

TAGS = [
    ("password", "Password"), ("sso", "Single Sign-On"), ("self-service", "Self-Service"),
    ("vpn", "VPN"), ("remote", "Remote Work"), ("network", "Network"),
    ("wifi", "Wi-Fi"), ("guest", "Guest Access"),
    ("software", "Software"), ("access", "Access"), ("approval", "Approval"),
    ("installation", "Installation"), ("outlook", "Outlook"), ("email", "Email"),
    ("troubleshooting", "Troubleshooting"), ("signature", "Signature"),
    ("printer", "Printer"), ("devices", "Devices"), ("setup", "Setup"),
    ("teams", "Teams"), ("collaboration", "Collaboration"),
    ("mfa", "MFA"), ("security", "Security"), ("account", "Account"),
    ("laptop", "Laptop"), ("performance", "Performance"),
    ("phishing", "Phishing"), ("onboarding", "Onboarding"),
    ("maintenance", "Maintenance"), ("incident", "Incident"), ("change", "Change"),
    ("identity", "Identity"), ("storage", "Storage"), ("migration", "Migration"),
    ("portal", "Portal"), ("feature", "Feature"), ("outage", "Outage"),
    ("training", "Training"), ("digest", "Digest"), ("monthly", "Monthly"),
    ("awareness", "Awareness"), ("focus", "Focus"), ("product", "Product"),
    ("macos", "macOS"), ("hardware", "Hardware"),
]


def _p(*paragraphs: str) -> str:
    """Join paragraphs into a single body string with blank-line separators."""
    return "\n\n".join(paragraphs)


ARTICLES = [
    {
        "title": "How to reset your enterprise password",
        "summary": "Step-by-step guide to resetting your password via the self-service portal.",
        "reading_time_minutes": 3,
        "category": "access-accounts",
        "tag_slugs": ["password", "sso", "self-service"],
        "body": _p(
            "If you have forgotten your enterprise password or it has expired, you can reset it yourself through the self-service portal without raising a ticket. The whole process takes about two minutes and works from any browser, including your phone.",
            "Before you begin, make sure you have access to a registered recovery method - either your authenticator app or your backup email. If you have lost access to both, contact the IT Service Desk so they can verify your identity in person or over a recorded call.",
            "To reset your password, open the self-service portal and choose 'Forgot password'. Verify your identity by approving the prompt in your authenticator app or entering the one-time code sent to your backup email. Then choose a new password that satisfies the policy shown on screen: at least twelve characters, mixing upper and lower case, a number, and a symbol. Avoid reusing any of your last five passwords.",
            "Once confirmed, your new password syncs across every corporate application within a few minutes. If a particular app still rejects the old password, sign out fully and sign back in. Never share your password or approve an MFA prompt you did not initiate - IT will never ask you for your password.",
        ),
    },
    {
        "title": "Connecting to the corporate VPN",
        "summary": "Configure the VPN client on Windows and macOS for secure remote access.",
        "reading_time_minutes": 6,
        "category": "network-vpn",
        "tag_slugs": ["vpn", "remote", "network"],
        "body": _p(
            "The corporate VPN gives you secure, encrypted access to internal systems and file shares when you are working away from the office. You should connect to it any time you handle company data on an untrusted network, such as home Wi-Fi, a hotel, or a coffee shop.",
            "To install the client, open the Software Center, search for 'Corporate VPN', and click Install - the client is pre-approved so no request is needed. Launch it once installed and sign in with your enterprise single sign-on. Select the gateway nearest to you and click Connect; a lock icon in the status bar confirms that your traffic is now protected.",
            "On macOS the flow is identical, but you may be prompted to approve a system extension the first time you connect. Open System Settings, allow the extension from the developer, and reconnect. If the VPN disconnects frequently, prefer a wired connection or move closer to your Wi-Fi access point, and disable any personal VPN software that may conflict.",
            "For advanced users, the connection profile uses SSO authentication against gateway vpn.corp.example.com with split tunnelling disabled, so all traffic is routed through the corporate network. If you cannot reach an internal site while connected, confirm you are on the correct gateway and that your device clock is accurate, since a skewed clock breaks the security handshake.",
        ),
    },
    {
        "title": "Requesting new software access",
        "summary": "How to raise a software access request and what approvals are required.",
        "reading_time_minutes": 4,
        "category": "software",
        "tag_slugs": ["software", "access", "approval"],
        "body": _p(
            "When you need an application that is not already installed or licensed to you, you can raise a software access request from the self-service portal. This keeps licensing compliant and ensures the right approvals are captured automatically.",
            "Open the Software Center, find the application you need, and choose Request. The portal shows whether the app is free to install immediately or requires approval. Business applications with a per-seat licence cost usually route to your line manager and, for regulated tools, to the data or security owner as well.",
            "Each approver sees the business justification you entered, so be specific about why you need the tool and for how long. You can track the request status in real time from your dashboard - no need to chase a ticket. Most approvals complete within one business day.",
            "Once approved, the application either installs automatically or appears as an available install in the Software Center. If your request is declined, the approver's note explains why and often suggests an approved alternative that meets the same need.",
        ),
    },
    {
        "title": "Fixing Outlook when it won't open",
        "summary": "Common fixes for Outlook startup issues, from safe mode to profile repair.",
        "reading_time_minutes": 5,
        "category": "email",
        "tag_slugs": ["outlook", "email", "troubleshooting"],
        "body": _p(
            "When Outlook fails to open, freezes on the splash screen, or crashes immediately, the cause is almost always a corrupted profile or a misbehaving add-in. Work through these fixes in order - most issues resolve at the second step.",
            "First, start Outlook in safe mode by holding the Ctrl key while you launch it. Safe mode disables add-ins and custom toolbars. If Outlook opens cleanly this way, an add-in is the culprit: go to File, then Options, then Add-ins, and disable anything you added recently, restarting between each change to find the offender.",
            "If safe mode does not help, repair your Office installation. Open 'Programs and Features', select Microsoft Office, choose Change, and run the Quick Repair; if that fails, run the Online Repair, which reinstalls the components without touching your mail. Your messages live on the server, so nothing is lost.",
            "As a last resort, recreate your mail profile from the Mail control panel. Add a new profile, let it auto-discover your mailbox, and set it as the default. This resets local settings such as signatures and rules but leaves your server-side mail intact. If Outlook still will not start, capture the exact error text and open a ticket so the service desk can review the crash logs.",
        ),
    },
    {
        "title": "Setting up a network printer",
        "summary": "Add and configure an office printer on Windows and macOS in a few steps.",
        "reading_time_minutes": 4,
        "category": "hardware",
        "tag_slugs": ["printer", "devices", "setup"],
        "body": _p(
            "Office printers are shared over the network, so you can print from anywhere in the building once the printer is added to your device. You will need the printer's queue name, which is printed on a label near the device or listed on the floor's IT signage.",
            "On Windows, open Settings, go to Bluetooth & devices, then Printers & scanners, and choose Add device. Pick the printer from the discovered list, or select 'Add manually' and enter the print server path in the form \\\\printserver\\queue-name. Windows downloads the driver automatically and sets the printer up in under a minute.",
            "On macOS, open System Settings, choose Printers & Scanners, and click the Add button. Select the printer from the Default or IP tab, confirm the driver, and click Add. If prompted, authenticate with your enterprise credentials so secure release printing works at the device.",
            "With secure print enabled, your jobs are held until you tap your badge at any enrolled printer, which prevents documents from sitting uncollected in the tray. If a printer does not appear or reports it is offline, confirm you are on the corporate network or VPN, and check the Service Status board in case that device is under maintenance.",
        ),
    },
    {
        "title": "Setting up Microsoft Teams on desktop and mobile",
        "summary": "Install, sign in, and configure notifications for Teams across your devices.",
        "reading_time_minutes": 5,
        "category": "software",
        "tag_slugs": ["teams", "collaboration", "setup"],
        "body": _p(
            "Microsoft Teams is the hub for chat, calls, meetings, and file collaboration. Setting it up on both your desktop and your phone means you stay reachable without being chained to your laptop.",
            "On desktop, install Teams from the Software Center and sign in with your enterprise single sign-on. On mobile, download the official Microsoft Teams app from your device's app store, sign in with the same account, and approve the MFA prompt. Your chats, teams, and channels sync automatically across every device.",
            "Organise your work by pinning the channels you use most and hiding the ones you do not. Channels keep project conversations, files, and tabs in one place, so prefer posting in a channel over a private chat when the topic concerns the wider team.",
            "Finally, tune your notifications so Teams helps rather than interrupts. Set channel notifications to only the ones that matter, enable quiet hours on mobile, and use your presence and status message to signal focus time. A few minutes of setup here protects hours of concentration each week.",
        ),
    },
    {
        "title": "Enabling multi-factor authentication (MFA)",
        "summary": "Protect your account by enabling MFA with an authenticator app.",
        "reading_time_minutes": 4,
        "category": "security",
        "tag_slugs": ["mfa", "security", "account"],
        "body": _p(
            "Multi-factor authentication (MFA) adds a second step to sign-in so that even if your password is stolen, an attacker still cannot access your account. It is the single most effective security control you can turn on, and it blocks the vast majority of account-takeover attempts.",
            "To enable it, open your profile menu and go to Security settings, then choose 'Set up multi-factor authentication'. Install an authenticator app such as Microsoft Authenticator on your phone if you do not already have one, then scan the QR code shown on screen to link the app to your account.",
            "Always add a backup method - a second device or a set of one-time recovery codes - and store the recovery codes somewhere safe and offline. This prevents you from being locked out if you lose or replace your phone. Test the prompt once to confirm it works before you finish.",
            "From then on, you will approve a prompt or enter a six-digit code when you sign in from a new device. If you ever receive an MFA prompt you did not trigger, deny it and change your password immediately, then report it to the security team - it means someone has your password and is trying to get in.",
        ),
    },
    {
        "title": "Troubleshooting a slow or unstable laptop",
        "summary": "Diagnose performance issues and reclaim speed with a guided checklist.",
        "reading_time_minutes": 7,
        "category": "hardware",
        "tag_slugs": ["laptop", "performance", "troubleshooting"],
        "body": _p(
            "A laptop that has become slow or keeps freezing almost always has a fixable cause. Before assuming the hardware is failing, work through this checklist, which resolves the large majority of performance complaints.",
            "Start with the built-in performance monitor: open Task Manager on Windows or Activity Monitor on macOS and sort by CPU and then by memory. A single process pinned at high usage points you straight at the culprit - often a runaway browser tab, a stuck sync client, or an antivirus scan. Restarting that process, or the machine, frees the resources it was holding.",
            "Next, trim start-up bloat. Many apps launch themselves at login and quietly consume memory. Disable the ones you do not need from the Start-up tab so your machine boots faster and stays responsive. Then free disk space: a drive that is nearly full slows everything down, so empty the recycle bin, clear temporary files, and remove large downloads you no longer need.",
            "Make sure Windows or macOS and your drivers are fully up to date, since updates frequently fix performance and stability bugs. A pending update that needs a restart can also cause sluggishness until it is applied. Finally, if the laptop is still slow after all of this - especially if it runs hot, the fan is constant, or it shuts down unexpectedly - it may be a hardware issue such as a failing disk or degraded battery. Capture when the problem happens and open a ticket for a hardware check.",
        ),
    },
    {
        "title": "Recognising and reporting phishing emails",
        "summary": "Spot the tell-tale signs of phishing and report suspicious messages safely.",
        "reading_time_minutes": 5,
        "category": "security",
        "tag_slugs": ["phishing", "security", "email"],
        "body": _p(
            "Phishing is the number-one way corporate accounts get compromised. Attackers send emails that impersonate trusted brands, colleagues, or IT itself, hoping you will click a link, open an attachment, or hand over your credentials. Learning the signals takes only a few minutes and protects the whole organisation.",
            "The tell-tale signs are consistent: a sense of urgency ('your account will be suspended in 24 hours'), a request for your password or payment details, a mismatched or look-alike sender address, generic greetings, subtle spelling errors, and links whose real destination differs from the text. Hover over any link to preview where it truly goes before you click - and never enter your credentials into a page you reached from an email link.",
            "When something feels off, trust that instinct. Genuine IT requests never ask for your password, and a real supplier will not object to you verifying a request through a known channel such as a phone number you already have on file.",
            "If you receive a suspicious message, use the 'Report Phishing' button in your mail client rather than simply deleting it. Reporting routes the message to the security team, who can block the sender, pull the email from other inboxes, and shut the campaign down faster. If you think you already clicked a link or entered your password, change your password immediately and report it - acting quickly limits the damage.",
        ),
    },
    {
        "title": "Configuring Outlook email signatures",
        "summary": "Create a compliant corporate signature and set it as your default.",
        "reading_time_minutes": 3,
        "category": "email",
        "tag_slugs": ["outlook", "email", "signature"],
        "body": _p(
            "A consistent email signature makes your messages look professional and satisfies the company's disclosure requirements. This guide shows you how to create a compliant signature in Outlook and set it as your default for new mail and replies.",
            "In Outlook, go to File, then Options, then Mail, and click Signatures. Create a new signature and enter your name, job title, department, and business phone. Keep it to a few lines, use the approved font and the corporate colour, and avoid large images or background colours that render poorly on mobile and in dark mode.",
            "If your role requires a legal disclaimer or confidentiality notice, copy the approved wording from the intranet rather than writing your own, so the text stays compliant. Do not add quotes, marketing banners, or personal artwork unless your team has approved them.",
            "Finally, set the signature as the default for New messages and for Replies and forwards using the drop-downs at the top of the dialog. Send yourself a test email to confirm it looks right on both desktop and your phone before you rely on it.",
        ),
    },
    {
        "title": "Connecting to office Wi-Fi and guest networks",
        "summary": "Join the corporate wireless network and set up guest access for visitors.",
        "reading_time_minutes": 4,
        "category": "network-vpn",
        "tag_slugs": ["wifi", "network", "guest"],
        "body": _p(
            "Company devices should connect to the corporate wireless network, which authenticates you with your enterprise account and encrypts your traffic. Visitors and personal devices should use the separate guest network, which is isolated from internal systems.",
            "To join the corporate network, select it from your device's Wi-Fi list and sign in with your enterprise username and password when prompted; on a managed laptop this often happens automatically. If your device asks you to trust a certificate, accept the corporate certificate - this proves you are connecting to the genuine network and not an impostor access point.",
            "For visitors, connect to the guest network and open any web page to bring up the sign-in portal. Guests can self-register with an email address to receive a time-limited code, or you can sponsor access for them from the guest portal, which sends them a code valid for the length of their visit.",
            "The guest network provides internet access only and cannot reach internal file shares, printers, or applications, so use the corporate network or VPN for your work. If you cannot connect at all, forget the network on your device and rejoin, and confirm your account password is current, since an expired password blocks Wi-Fi authentication.",
        ),
    },
    {
        "title": "Installing approved software from the Software Center",
        "summary": "Find, request, and install company-approved applications self-service.",
        "reading_time_minutes": 4,
        "category": "software",
        "tag_slugs": ["software", "installation", "self-service"],
        "body": _p(
            "The Software Center is your self-service app store for company-approved applications. Instead of raising a ticket and waiting, you can browse the catalogue and install most tools yourself in a couple of clicks.",
            "Open the Software Center from your Start menu or applications folder and browse or search the catalogue. Each entry shows a short description, the publisher, and whether the app installs immediately or needs approval first. Apps that are already licensed to your role install straight away.",
            "For applications that require approval - typically those with a per-seat licence cost or elevated permissions - choose Request, enter a brief business justification, and submit. The request routes to the right approver automatically, and you can follow its progress from your dashboard.",
            "Once an install begins, keep your device on and connected until it completes; some larger applications also need a restart to finish. The Software Center handles updates too, so keep an eye out for update notifications and apply them promptly, as they often include important security fixes.",
        ),
    },
]

VIDEOS = [
    {
        "title": "Setting up multi-factor authentication",
        "summary": "A 5-minute walkthrough of enabling MFA on your enterprise account.",
        "thumbnail_url": "https://cdn.itservicehub.dev/thumbnails/security.png",
        "duration_seconds": 312,
        "difficulty": "beginner",
        "instructor": "Maria Alvarez",
        "category": "security",
        "tag_slugs": ["mfa", "security", "onboarding"],
        "transcript": [
            {"start_seconds": 0, "text": "Welcome. In this video we set up multi-factor authentication on your enterprise account."},
            {"start_seconds": 24, "text": "First, open the security settings from your profile menu."},
            {"start_seconds": 72, "text": "Choose your preferred authenticator app and scan the QR code to link it."},
            {"start_seconds": 138, "text": "Add a backup method and save your recovery codes so you never get locked out."},
            {"start_seconds": 210, "text": "Finally, we test the prompt to confirm everything works end to end."},
        ],
    },
    {
        "title": "Using the VPN on macOS",
        "summary": "Installing and connecting the VPN client on macOS for secure remote access.",
        "thumbnail_url": "https://cdn.itservicehub.dev/thumbnails/network.png",
        "duration_seconds": 268,
        "difficulty": "beginner",
        "instructor": "Maria Alvarez",
        "category": "network-vpn",
        "tag_slugs": ["vpn", "macos", "remote"],
        "transcript": [
            {"start_seconds": 0, "text": "This guide covers VPN setup on macOS from install to connection."},
            {"start_seconds": 40, "text": "Download the client from the Software Center - it is pre-approved."},
            {"start_seconds": 96, "text": "Sign in with your enterprise single sign-on and approve the system extension."},
            {"start_seconds": 168, "text": "Choose the nearest gateway, connect, and confirm the lock icon appears."},
        ],
    },
    {
        "title": "Mastering Outlook: rules & focused inbox",
        "summary": "Tame your inbox with rules, categories, and the focused inbox.",
        "thumbnail_url": "https://cdn.itservicehub.dev/thumbnails/productivity.png",
        "duration_seconds": 426,
        "difficulty": "intermediate",
        "instructor": "Sam Okoro",
        "category": "productivity",
        "tag_slugs": ["outlook", "email", "focus"],
        "transcript": [
            {"start_seconds": 0, "text": "In this session we make Outlook work for you instead of against you."},
            {"start_seconds": 30, "text": "Start by enabling the Focused Inbox to separate priority mail."},
            {"start_seconds": 120, "text": "Now we create a rule to file newsletters into a folder automatically."},
            {"start_seconds": 260, "text": "Categories and quick steps keep everything tidy and searchable."},
        ],
    },
    {
        "title": "Resetting your enterprise password",
        "summary": "Reset or unlock your account in minutes using the self-service portal.",
        "thumbnail_url": "https://cdn.itservicehub.dev/thumbnails/access.png",
        "duration_seconds": 184,
        "difficulty": "beginner",
        "instructor": "Maria Alvarez",
        "category": "access-accounts",
        "tag_slugs": ["password", "self-service", "onboarding"],
        "transcript": [
            {"start_seconds": 0, "text": "Locked out? Let's reset your password the fast, self-service way."},
            {"start_seconds": 34, "text": "Open the self-service portal and choose Forgot password."},
            {"start_seconds": 92, "text": "Approve the prompt in your authenticator app to verify it is really you."},
            {"start_seconds": 140, "text": "Pick a strong new password and you are back in across every app."},
        ],
    },
    {
        "title": "Spotting phishing emails before you click",
        "summary": "Learn the tell-tale signs of phishing and how to report suspicious mail.",
        "thumbnail_url": "https://cdn.itservicehub.dev/thumbnails/security.png",
        "duration_seconds": 358,
        "difficulty": "intermediate",
        "instructor": "Sam Okoro",
        "category": "security",
        "tag_slugs": ["phishing", "security", "email"],
        "transcript": [
            {"start_seconds": 0, "text": "Phishing is the number-one way accounts get compromised."},
            {"start_seconds": 48, "text": "Check the sender address and hover over links before you click anything."},
            {"start_seconds": 150, "text": "Never enter your credentials into a page you reached from an email link."},
            {"start_seconds": 250, "text": "Use the Report Phishing button to alert the security team instantly."},
        ],
    },
    {
        "title": "Getting productive with Microsoft Teams",
        "summary": "Set up Teams across devices and collaborate with chat, calls, and channels.",
        "thumbnail_url": "https://cdn.itservicehub.dev/thumbnails/productivity.png",
        "duration_seconds": 512,
        "difficulty": "beginner",
        "instructor": "Sam Okoro",
        "category": "software",
        "tag_slugs": ["teams", "collaboration", "setup"],
        "transcript": [
            {"start_seconds": 0, "text": "Teams is your hub for chat, calls, meetings, and files."},
            {"start_seconds": 60, "text": "Install it on your phone as well so you are reachable anywhere."},
            {"start_seconds": 220, "text": "Channels keep project conversations and files in one place."},
            {"start_seconds": 400, "text": "Fine-tune notifications to protect your focus time."},
        ],
    },
    {
        "title": "Speeding up a slow laptop",
        "summary": "A guided checklist to diagnose performance issues and reclaim speed.",
        "thumbnail_url": "https://cdn.itservicehub.dev/thumbnails/hardware.png",
        "duration_seconds": 604,
        "difficulty": "advanced",
        "instructor": "Sam Okoro",
        "category": "hardware",
        "tag_slugs": ["laptop", "performance", "troubleshooting"],
        "transcript": [
            {"start_seconds": 0, "text": "A slow laptop almost always has a fixable cause."},
            {"start_seconds": 70, "text": "Start with the built-in performance monitor to find the heavy process."},
            {"start_seconds": 300, "text": "Trim the start-up apps you do not need and free some disk space."},
            {"start_seconds": 520, "text": "If it is still slow, it may be time for a hardware check."},
        ],
    },
    {
        "title": "Installing approved software the self-service way",
        "summary": "Find, request, and install company-approved apps from the Software Center.",
        "thumbnail_url": "https://cdn.itservicehub.dev/thumbnails/software.png",
        "duration_seconds": 226,
        "difficulty": "beginner",
        "instructor": "Maria Alvarez",
        "category": "software",
        "tag_slugs": ["software", "installation", "self-service"],
        "transcript": [
            {"start_seconds": 0, "text": "The Software Center is your self-service app store."},
            {"start_seconds": 40, "text": "Search the catalogue for the application you need."},
            {"start_seconds": 120, "text": "Some apps need a quick approval - request it right here."},
            {"start_seconds": 180, "text": "Click Install and you are done."},
        ],
    },
]

NEWSLETTERS = [
    {
        "title": "IT Digest - June 2026",
        "summary": "Security awareness month, new self-service tooling, and the maintenance windows to watch.",
        "issue_number": 18,
        "topics": ["Security", "Tooling", "Maintenance"],
        "read_time_minutes": 6,
        "publish_date": "2026-06-28T09:00:00Z",
        "category": "announcements",
        "tag_slugs": ["digest", "monthly", "security"],
        "body": _p(
            "Security Awareness Month. This June we are putting security front and centre. Phishing remains the number-one way accounts get compromised, so we are asking everyone to take five minutes to review the warning signs: urgency, requests for your password, and look-alike sender addresses. If you have not already enabled multi-factor authentication, do it today - it blocks the vast majority of account-takeover attempts even when a password leaks.",
            "Track requests from your dashboard. You can now follow the status of software access requests directly from the self-service portal, with no more chasing tickets. The status updates in real time as your request moves through each approval, and the approver's notes appear inline so you always know what is happening and why.",
            "Maintenance windows to watch. VPN access will be intermittent this weekend while we upgrade the gateway fleet. Plan any remote work around the published window and save your progress before it begins. Looking further ahead, a short single sign-on upgrade next Wednesday evening will briefly re-prompt everyone to sign in - this is expected and safe.",
            "As always, if you are stuck, ask the AI Assistant or open a ticket. The knowledge base has step-by-step guides for every topic mentioned here, from enabling MFA to connecting to the VPN.",
        ),
    },
    {
        "title": "Security Spotlight - Phishing on the Rise",
        "summary": "A deep dive into the phishing wave hitting inboxes and the habits that stop it.",
        "issue_number": 17,
        "topics": ["Phishing", "Reporting", "MFA"],
        "read_time_minutes": 5,
        "publish_date": "2026-06-14T09:00:00Z",
        "category": "security",
        "tag_slugs": ["security", "phishing", "awareness"],
        "body": _p(
            "Phishing is on the rise. Attackers are getting better at impersonating trusted brands and colleagues, and a convincing email can look almost identical to the real thing. The difference is in the details, so slow down before you act on any message that creates urgency or asks for credentials.",
            "How to spot it in five seconds. Check the sender's full address, not just the display name. Hover over links to preview their true destination before clicking. Be sceptical of unexpected attachments and of any message that pressures you to act immediately. Remember that genuine IT requests never ask for your password.",
            "Why MFA matters. Even if an attacker steals your password, multi-factor authentication stops them at the door. It is the single most effective control you can turn on today, and it takes only a couple of minutes to enable with an authenticator app.",
            "Reporting made easy. If you see something suspicious, use the Report Phishing button in your mail client rather than just deleting the message. Every report helps the security team shut down campaigns faster by blocking the sender and pulling the email from other inboxes. If you think you already clicked, change your password and report it right away.",
        ),
    },
    {
        "title": "Productivity Playbook - Master Your Inbox",
        "summary": "Reclaim hours every week with Outlook rules, Teams etiquette, and focus time.",
        "issue_number": 116,
        "topics": ["Outlook", "Teams", "Focus"],
        "read_time_minutes": 7,
        "publish_date": "2026-05-30T09:00:00Z",
        "category": "productivity",
        "tag_slugs": ["productivity", "outlook", "teams"],
        "body": _p(
            "Tame your inbox. Rules do the filing for you. Set up a handful of rules to route newsletters, system notifications, and project mail into folders automatically, and your inbox becomes a genuine to-do list again instead of a firehose. Combine rules with the Focused Inbox so that only priority mail lands in front of you.",
            "Protect your focus time. Teams notifications are helpful right up until they are not. Tune them so only the conversations that truly matter interrupt you, enable quiet hours on mobile, and block focus time on your calendar so colleagues can see when you are heads-down. Your status message is a simple, powerful way to set expectations.",
            "A five-minute inbox-zero routine. Once a day, process your inbox top to bottom: reply if it takes under two minutes, delegate or flag if it takes longer, file anything you only need for reference, and delete the rest. The goal is not an empty inbox for its own sake but a clear picture of what actually needs your attention.",
            "Small habits compound. A few rules, tuned notifications, and one daily pass through your inbox can reclaim several hours a week - time better spent on the work that matters most.",
        ),
    },
    {
        "title": "What's New in IT - Spring Releases",
        "summary": "The self-service features, tooling, and hardware refresh landing this quarter.",
        "issue_number": 15,
        "topics": ["Self-service", "Hardware", "Roadmap"],
        "read_time_minutes": 4,
        "publish_date": "2026-05-12T09:00:00Z",
        "category": "announcements",
        "tag_slugs": ["product", "feature", "self-service"],
        "body": _p(
            "Self-service software installs are here. You can now install company-approved applications yourself from the Software Center, with no ticket and no waiting. Apps that need approval show a quick request flow instead, and you can track every request from your dashboard in real time.",
            "Faster laptops incoming. The hardware refresh cycle is bringing quicker machines with more memory and longer battery life. Watch your inbox for your eligibility window, and when it arrives, the self-service portal will walk you through backing up and migrating to your new device.",
            "A sneak peek at the AI Assistant. We are piloting an AI Assistant that answers IT questions in plain language and points you straight to the right knowledge-base article, video, or request. It learns from our own governed content, so its answers stay accurate and on-policy.",
            "Everything mentioned here has a matching guide in the knowledge base, so if you want the step-by-step, just search for the topic or ask the Assistant.",
        ),
    },
]

ALERTS = [
    {
        "title": "Scheduled VPN maintenance this weekend",
        "summary": "VPN access may be intermittent while we upgrade the gateway fleet.",
        "severity": "warning",
        "kind": "maintenance",
        "op_status": "scheduled",
        "audience": "All employees",
        "affected_systems": ["Corporate VPN", "Remote access"],
        "maintenance_window": "Sat 05 Jul, 02:00-04:00 UTC",
        "active_from": "2026-07-05T02:00:00Z",
        "active_until": "2026-07-05T04:00:00Z",
        "category": "network-vpn",
        "tag_slugs": ["vpn", "maintenance"],
        "body": _p(
            "We are upgrading the VPN gateway fleet this weekend to improve stability and add capacity. During the maintenance window, VPN connections may drop and reconnects can take longer than usual.",
            "The work is scheduled for Saturday 05 July, 02:00 to 04:00 UTC. If you need to work remotely during this time, save your progress frequently and expect brief interruptions. No action is required on your part - clients will reconnect automatically once the upgrade completes.",
            "If you still cannot connect after the window closes, quit and relaunch the VPN client, and confirm your account password is current. Persistent issues after 05:00 UTC should be raised with the service desk.",
        ),
    },
    {
        "title": "Active phishing campaign targeting employees",
        "summary": "Do not click links in emails claiming your account is suspended. Report them.",
        "severity": "critical",
        "kind": "incident",
        "op_status": "monitoring",
        "audience": "All employees",
        "affected_systems": ["Email", "Identity"],
        "active_from": "2026-06-28T00:00:00Z",
        "category": "security",
        "tag_slugs": ["phishing", "security", "incident"],
        "body": _p(
            "We are tracking an active phishing campaign targeting employees. The emails claim your account has been suspended and pressure you to click a link and 'verify' your credentials on a fake sign-in page.",
            "Do not click links in these messages and never enter your password. Genuine IT communications will never ask you to confirm your password through an email link. Check the sender's full address and hover over links to see their true destination.",
            "If you receive one of these emails, report it with the Report Phishing button so we can block the sender and remove it from other inboxes. If you have already clicked a link or entered your password, change your password immediately and contact the security team - acting fast limits the damage.",
        ),
    },
    {
        "title": "New self-service portal features available",
        "summary": "You can now track software requests directly from your dashboard.",
        "severity": "info",
        "kind": "announcement",
        "op_status": "resolved",
        "audience": "All employees",
        "affected_systems": ["Self-service portal"],
        "active_from": "2026-06-20T00:00:00Z",
        "category": "announcements",
        "tag_slugs": ["portal", "feature"],
        "body": _p(
            "The self-service portal has a new feature: you can now track the status of your software access requests directly from your dashboard.",
            "Each request shows its current stage, the approver, and any notes, all updating in real time as it moves through the approval flow. This removes the need to raise a follow-up ticket just to ask where a request has got to.",
            "Open your dashboard to try it out. The knowledge base has a short guide on requesting software access if you would like a refresher on how the process works end to end.",
        ),
    },
    {
        "title": "Email delivery delays for external recipients",
        "summary": "Outbound mail to some external domains is delayed while a provider recovers.",
        "severity": "critical",
        "kind": "incident",
        "op_status": "investigating",
        "audience": "All employees",
        "affected_systems": ["Email", "Outbound relay"],
        "active_from": "2026-07-02T06:15:00Z",
        "category": "email",
        "tag_slugs": ["email", "outage", "incident"],
        "body": _p(
            "We are investigating delays affecting outbound email to some external domains. Messages to internal recipients and to most external domains are unaffected.",
            "Affected messages are being queued and retried automatically, so you do not need to resend them - they will deliver once the upstream provider recovers. Please avoid sending duplicate copies, as this adds to the queue and slows recovery.",
            "Our team is engaged with the provider and monitoring the queue closely. We will update this alert as the situation changes. If a time-critical message must reach an external recipient now, contact them through an alternative channel such as a phone call.",
        ),
    },
    {
        "title": "Planned identity provider upgrade",
        "summary": "Single sign-on will briefly re-prompt for login during a security upgrade.",
        "severity": "warning",
        "kind": "maintenance",
        "op_status": "scheduled",
        "audience": "All employees",
        "affected_systems": ["Single sign-on", "Identity"],
        "maintenance_window": "Wed 09 Jul, 22:00-23:00 UTC",
        "active_from": "2026-07-09T22:00:00Z",
        "active_until": "2026-07-09T23:00:00Z",
        "category": "security",
        "tag_slugs": ["sso", "maintenance", "identity"],
        "body": _p(
            "We are performing a security upgrade to the identity provider that powers single sign-on. During the work, active sessions will be refreshed, so you may be prompted to sign in again across corporate applications.",
            "The upgrade is scheduled for Wednesday 09 July, 22:00 to 23:00 UTC. Re-prompting for sign-in is expected and safe - simply enter your credentials and approve the MFA prompt as usual.",
            "If you have your authenticator app set up, keep your phone to hand during this window. There is no action required beforehand. Report any sign-in problems that persist after 23:00 UTC to the service desk.",
        ),
    },
    {
        "title": "Migrating file shares to the cloud",
        "summary": "Legacy network drives move to cloud storage over the next two weeks.",
        "severity": "info",
        "kind": "change",
        "op_status": "in-progress",
        "audience": "All employees",
        "affected_systems": ["Network drives", "Cloud storage"],
        "maintenance_window": "Rolling, 14-25 Jul",
        "active_from": "2026-07-14T00:00:00Z",
        "active_until": "2026-07-25T00:00:00Z",
        "category": "software",
        "tag_slugs": ["migration", "storage", "change"],
        "body": _p(
            "Over the next two weeks we are migrating legacy network drives to cloud storage. This gives you faster access, automatic versioning, and the ability to reach your files securely from anywhere.",
            "The migration is rolling from 14 to 25 July, department by department. When your area's drives move, existing mapped links will redirect automatically for a transition period, and you will receive an email with the new cloud location and a short guide.",
            "During your department's migration window, avoid making large structural changes to shared folders, as this can slow the copy. If a file appears to be missing after your area has migrated, check the cloud location first, then contact the service desk if you still cannot find it.",
        ),
    },
    {
        "title": "Printing service degraded in the north wing",
        "summary": "Some office printers are offline while we replace a print server.",
        "severity": "warning",
        "kind": "incident",
        "op_status": "identified",
        "audience": "North wing",
        "affected_systems": ["Print services"],
        "active_from": "2026-07-01T13:00:00Z",
        "category": "hardware",
        "tag_slugs": ["printer", "hardware", "incident"],
        "body": _p(
            "Printers in the north wing are currently offline or intermittent while we replace a failed print server. We have identified the cause and are working on the fix.",
            "In the meantime, use printers in the central or south wings, which are unaffected. Secure release printing still works there - tap your badge at any enrolled device to collect your job.",
            "We expect service to be restored shortly and will update this alert when the replacement server is live. Thank you for your patience; there is no need to log individual tickets for north-wing printers while this alert is active.",
        ),
    },
    {
        "title": "Mandatory security-awareness training rollout",
        "summary": "A short annual security course is now assigned to every employee.",
        "severity": "info",
        "kind": "change",
        "op_status": "in-progress",
        "audience": "All employees",
        "affected_systems": ["Learning portal"],
        "maintenance_window": "Complete by 31 Jul",
        "active_from": "2026-06-25T00:00:00Z",
        "active_until": "2026-07-31T00:00:00Z",
        "category": "security",
        "tag_slugs": ["training", "security", "change"],
        "body": _p(
            "A short annual security-awareness course has been assigned to every employee through the learning portal. It takes about twenty minutes and covers phishing, passwords, and safe handling of company data.",
            "Please complete the course by 31 July. You can pause and resume it at any time, and it works on both desktop and mobile. Your completion is recorded automatically once you finish the final quiz.",
            "This training is a key part of keeping the organisation secure - the habits it reinforces, such as spotting phishing and using MFA, are what stop the majority of real attacks. If you have any trouble accessing the portal, raise a ticket and we will help.",
        ),
    },
]

DEMO_USER = {
    "email": "priya.sharma@itservicehub.dev",
    "full_name": "Priya Sharma",
    "password": "User!2345Demo",
    "role_codes": ["user"],
}


# --------------------------------------------------------------------------- #
# Seeding routines
# --------------------------------------------------------------------------- #
def seed_categories(token: str) -> dict[str, str]:
    """Create categories; return {slug: id}. Reuses existing on 409."""
    slug_to_id: dict[str, str] = {}
    for cat in CATEGORIES:
        status, data = api_raw("POST", "/taxonomy/categories", token, cat)
        if status in (200, 201):
            slug_to_id[cat["slug"]] = data["id"]
            print(f"  + category created: {cat['name']}")
        elif status == 409:
            print(f"  = category exists:  {cat['name']}")
        else:
            raise ApiError("POST", "/taxonomy/categories", status, data)

    # Fetch the full list so we can resolve ids for any that already existed.
    listing = api("GET", "/taxonomy/categories?page_size=100", token)
    items = listing["items"] if isinstance(listing, dict) else listing
    for item in items:
        slug_to_id[item["slug"]] = item["id"]
    return slug_to_id


def seed_tags(token: str) -> int:
    created = 0
    for slug, name in TAGS:
        status, data = api_raw("POST", "/taxonomy/tags", token, {"slug": slug, "name": name})
        if status in (200, 201):
            created += 1
        elif status == 409:
            pass
        else:
            raise ApiError("POST", "/taxonomy/tags", status, data)
    print(f"  tags: {created} created, {len(TAGS) - created} already existed")
    return len(TAGS)


def _publish(token: str, base_path: str, item_id: str, change_summary: str) -> None:
    status, data = api_raw(
        "POST", f"{base_path}/{item_id}/publish", token,
        {"change_summary": change_summary},
    )
    # 409 / 422 on publish typically means "already published" - safe to ignore.
    if status not in (200, 201, 409, 422):
        raise ApiError("POST", f"{base_path}/{item_id}/publish", status, data)


def _list_all(token: str, base_path: str) -> list[dict[str, Any]]:
    """Return every item from a paginated content list endpoint."""
    out: list[dict[str, Any]] = []
    page = 1
    while True:
        listing = api("GET", f"{base_path}?page={page}&page_size=100", token)
        items = listing.get("items", []) if isinstance(listing, dict) else listing
        if not items:
            break
        out.extend(items)
        total = listing.get("total") if isinstance(listing, dict) else None
        if total is None or len(out) >= total:
            break
        page += 1
    return out


def _index_by_title(items: list[dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    idx: dict[str, list[dict[str, Any]]] = {}
    for it in items:
        idx.setdefault(it.get("title", ""), []).append(it)
    return idx


def seed_content(
    token: str,
    base_path: str,
    label: str,
    specs: list[dict[str, Any]],
    build_payload,
) -> tuple[int, int]:
    """Idempotently create + publish a list of content items keyed by title.

    The content endpoints do NOT enforce title uniqueness, so we list the
    existing items first and only POST the ones whose title is missing. Any
    matching item found is (re)published to guarantee it is live. Returns
    (created, existing).
    """
    existing_by_title = _index_by_title(_list_all(token, base_path))
    created = reused = 0
    for spec in specs:
        title = spec["title"]
        matches = existing_by_title.get(title)
        if matches:
            # Ensure at least the first copy is published.
            item = matches[0]
            if item.get("status") != "published":
                _publish(token, base_path, item["id"], "Initial publish")
            print(f"  = {label} exists:  {title}")
            reused += 1
            continue
        status, data = api_raw("POST", base_path, token, build_payload(spec))
        if status == 409:
            # A secondary uniqueness constraint (e.g. newsletter issue_number)
            # already holds a record we cannot see in the list. Treat as present.
            msg = data.get("message") if isinstance(data, dict) else data
            print(f"  = {label} conflict: {title} ({msg})")
            reused += 1
            continue
        if status not in (200, 201):
            raise ApiError("POST", base_path, status, data)
        _publish(token, base_path, data["id"], "Initial publish")
        print(f"  ✓ {label} published: {title}")
        created += 1
    return created, reused


def _article_payload(a: dict[str, Any], cats: dict[str, str]) -> dict[str, Any]:
    return {
        "title": a["title"],
        "summary": a["summary"],
        "body": a["body"],
        "reading_time_minutes": a["reading_time_minutes"],
        "category_id": cats[a["category"]],
        "tag_slugs": a["tag_slugs"],
    }


def _video_payload(v: dict[str, Any], cats: dict[str, str]) -> dict[str, Any]:
    return {
        "title": v["title"],
        "summary": v["summary"],
        "thumbnail_url": v["thumbnail_url"],
        "duration_seconds": v["duration_seconds"],
        "difficulty": v["difficulty"],
        "instructor": v["instructor"],
        "category_id": cats[v["category"]],
        "tag_slugs": v["tag_slugs"],
        "transcript": v["transcript"],
    }


def _newsletter_payload(n: dict[str, Any], cats: dict[str, str]) -> dict[str, Any]:
    return {
        "title": n["title"],
        "summary": n["summary"],
        "body": n["body"],
        "issue_number": n["issue_number"],
        "topics": n["topics"],
        "read_time_minutes": n["read_time_minutes"],
        "publish_date": n["publish_date"],
        "category_id": cats[n["category"]],
        "tag_slugs": n["tag_slugs"],
    }


def _alert_payload(al: dict[str, Any], cats: dict[str, str]) -> dict[str, Any]:
    payload = {
        "title": al["title"],
        "summary": al["summary"],
        "body": al["body"],
        "severity": al["severity"],
        "kind": al["kind"],
        "op_status": al["op_status"],
        "audience": al["audience"],
        "affected_systems": al["affected_systems"],
        "active_from": al["active_from"],
        "category_id": cats[al["category"]],
        "tag_slugs": al["tag_slugs"],
    }
    if "maintenance_window" in al:
        payload["maintenance_window"] = al["maintenance_window"]
    if "active_until" in al:
        payload["active_until"] = al["active_until"]
    return payload


def dedupe_content(token: str, base_path: str, label: str) -> int:
    """Remove extra copies of any title, keeping a single (published) item.

    Only used with --dedupe to repair a store that accumulated duplicates from
    a partial/re-run. Keeps the first published copy (or the first copy) per
    title and deletes the rest. Returns the number of records removed.
    """
    removed = 0
    for title, items in _index_by_title(_list_all(token, base_path)).items():
        if len(items) < 2:
            continue
        keep = next((i for i in items if i.get("status") == "published"), items[0])
        if keep.get("status") != "published":
            _publish(token, base_path, keep["id"], "Initial publish")
        for it in items:
            if it["id"] == keep["id"]:
                continue
            status, data = api_raw("DELETE", f"{base_path}/{it['id']}", token)
            if status not in (200, 204, 404):
                raise ApiError("DELETE", f"{base_path}/{it['id']}", status, data)
            removed += 1
        print(f"  - {label} deduped: kept 1 of {len(items)} -> {title}")
    return removed


def seed_demo_user(token: str) -> str:
    status, data = api_raw("POST", "/users", token, DEMO_USER)
    if status in (200, 201):
        print(f"  ✓ demo user created: {DEMO_USER['email']}")
        return "created"
    if status == 409:
        print(f"  = demo user exists:  {DEMO_USER['email']}")
        return "exists"
    raise ApiError("POST", "/users", status, data)


def reindex(token: str) -> Any:
    return api("POST", "/ai/reindex", token, json_body={})


# --------------------------------------------------------------------------- #
# Main
# --------------------------------------------------------------------------- #
def main() -> int:
    do_dedupe = "--dedupe" in sys.argv
    print(f"Seeding IT Service Hub demo content at {BASE_URL}\n")

    print("Authenticating as admin...")
    token = login()
    print("  ✓ logged in\n")

    print("Categories:")
    cats = seed_categories(token)
    print("\nTags:")
    seed_tags(token)

    # Optional cleanup: collapse any duplicate content down to one item per
    # title (repairs a store left messy by an interrupted/re-run). Off by
    # default; enable with `--dedupe`.
    if do_dedupe:
        print("\nDeduplicating existing content (--dedupe):")
        for path, lbl in (
            ("/knowledge", "article"),
            ("/videos", "video"),
            ("/newsletters", "newsletter"),
            ("/alerts", "alert"),
        ):
            dedupe_content(token, path, lbl)

    print("\nArticles:")
    articles = seed_content(
        token, "/knowledge", "article", list(ARTICLES),
        lambda a: _article_payload(a, cats),
    )
    print("\nVideos:")
    videos = seed_content(
        token, "/videos", "video", list(VIDEOS),
        lambda v: _video_payload(v, cats),
    )
    print("\nNewsletters:")
    newsletters = seed_content(
        token, "/newsletters", "newsletter", list(NEWSLETTERS),
        lambda n: _newsletter_payload(n, cats),
    )
    print("\nAlerts:")
    alerts = seed_content(
        token, "/alerts", "alert", list(ALERTS),
        lambda al: _alert_payload(al, cats),
    )

    print("\nDemo user:")
    user_state = seed_demo_user(token)

    print("\nTriggering AI reindex...")
    idx = reindex(token)

    # ------------------------------------------------------------------ #
    # Summary
    # ------------------------------------------------------------------ #
    def fmt(pair: tuple[int, int]) -> str:
        created, existing = pair
        return f"{created + existing:>3}  ({created} new, {existing} already present)"

    print("\n" + "=" * 60)
    print("SEED SUMMARY")
    print("=" * 60)
    print(f"  {'Categories':<22} {len(CATEGORIES):>3}")
    print(f"  {'Tags':<22} {len(TAGS):>3}")
    print(f"  {'Articles':<22} {fmt(articles)}")
    print(f"  {'Videos':<22} {fmt(videos)}")
    print(f"  {'Newsletters':<22} {fmt(newsletters)}")
    print(f"  {'Alerts':<22} {fmt(alerts)}")
    print(f"  {'Demo user':<22} {user_state}")

    print("\nAI reindex result:")
    if isinstance(idx, dict):
        print(f"  sources    {idx.get('sources')}")
        print(f"  chunks     {idx.get('chunks')}")
        print(f"  store_size {idx.get('store_size')}")
    else:
        print(f"  {idx}")
    print("=" * 60)
    print("\nDone. The demo environment is populated.")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except ApiError as exc:
        print(f"\nAPI ERROR: {exc}", file=sys.stderr)
        sys.exit(1)
    except requests.RequestException as exc:
        print(f"\nNETWORK ERROR: {exc}\nIs the server running at {BASE_URL}?", file=sys.stderr)
        sys.exit(1)
