# Sign-in user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

You sign in with a passkey or with a PIV smartcard.
There is no password.

## Prerequisites

- An account: register a new organization, or get an invitation link from your administrator. For how a user is added, see [IAM](../iam-admin/user.md).
- A security key or another passkey device and a browser that supports WebAuthn, or a smartcard whose certificate the browser can present.
- To register an organization: a hardware security key of a model that the server allows. You become an administrator of the organization, and the server accepts no software passkey for an administrator.

## First run

### Register a new organization

No button leads to registration. Open `#/register`.

1. On "Create your organization", fill in **Organization name**, **Your display name** and **Email address**.
2. Choose the **Tenant isolation**: **Keyspace**, the default, or **Barrier**. The form explains both. The server accepts **Barrier** only if its operator allowed it. For **Barrier**, see [barrier-ceremony](../barrier-ceremony/user.md).
3. Select **Create account** and touch your security key when the browser asks.

The page then shows one of these:

| Result | Next step |
|---|---|
| "Account created!" | You are signed in, and Overview opens after a moment. |
| "Awaiting approval" | An administrator of the server must approve the account, for example with `quicbaas iam user approve <user-id> --tenant <tenant>`. Until then you cannot sign in. Ask them for your organization id too: you need it to sign in. |
| "Check your email" | Follow the message you were sent. |

### Accept an invitation

1. Open the link you were given. Its address is `#/invite/<tenant>/<token>`. "Activate Your Account" shows when the invitation expires, and your name and email address if the invitation has them.
2. If both methods are offered, choose **FIDO2 / WebAuthn** or **PIV Certificate**.
3. For a passkey, select **Register Security Key / Passkey** and follow the browser. For PIV, paste the certificate into **PIV Certificate (PEM)**; its chain must be trusted by the server. Then select **Activate with PIV Certificate**.
4. Select **Go to Login** and sign in. Activation does not sign you in.

## Sign in with a passkey

1. Open `#/login`, or any screen without a session.
2. Select **Sign in with passkey**.
3. Enter your **Organization** and **Email address**. The organization is its id, not its name: "Account created!" shows it after you register, and it is the `<tenant>` part of an invitation link. The field starts as `system`, or as the one you last signed in to with a passkey from this browser.
4. Select **Authenticate** and use your key within 60 seconds.

## Sign in with a smartcard

1. Insert the card and open `#/login`.
2. Select **Sign in with smartcard** and choose the certificate when the browser asks.

The **Organization** field is not used for this method.

The server accepts the card only if all of these are true:

- The operator enabled PIV sign-in and set `iam.piv_login.allow_unattested`. A browser cannot send the card's proof that its key was made on the card, so without this setting the server refuses it.
- The certificate chains to a certificate authority that the server trusts for client certificates.
- The certificate is enrolled for your account, and the account is active.

After either method you arrive at [Overview](../system-overview/user.md), not at the screen you first asked for.

## Stay signed in, sign out

The session renews by itself while you work, up to a time limit that the server counts from your sign-in. Then you have to sign in again.
If the server answers a renewal with an error, even a temporary one, the session ends in every tab and you have to sign in again.
The console also checks the session with the server when you open or reload it. If the server cannot be reached then, the session ends in the same way.
Save your input before a planned restart of the server, and do not reload the console until the server is back.
**Sign out** in the header removes the stored sign-in from this browser and opens the sign-in page.
Other tabs of this browser that have the console open return to the sign-in page too.
The browser does this even when the server cannot be reached.

## Troubleshooting

When a session ends by itself, the sign-in page usually shows the reason, for example "Your session is no longer valid. Please sign in again."
It shows no reason in the other open tabs, or when the server refuses to renew an expired session as you open or reload the console.

| Message on the sign-in page | What to do |
|---|---|
| "Sign-in failed. Check your organization and email address, then try again." | The sign-in did not succeed. The page does not say why. |
| "No passkey is enrolled for this account in this organization." | Check the organization, or ask your administrator for an invitation. |
| "Your security key did not respond. Check that it is connected, then try again." | Reconnect the key and select **Authenticate** again. **Try again** returns to the first step and clears the email address. |
| "Authentication declined or canceled. Try again with your hardware key." | The browser's prompt was closed or declined. |
| "PIV smartcard login is not enabled on this server. Contact your admin." | Use a passkey. |
| "Your smartcard isn't recognized." | The server did not accept the certificate. Ask your administrator to check the conditions in [Sign in with a smartcard](#sign-in-with-a-smartcard). |
| "No matching PIV identity." | Insert the card, then try again. |
| "Can't reach the server right now." | Try again when the server is back. If the server is up, check that the browser supports WebAuthn and that the address starts with `https://` or is `localhost`: a passkey sign-in shows the same message when the browser offers the page no WebAuthn. |
| "Your session could not be confirmed. Please sign in again." | The server did not answer, or answered with an error, when the session was checked. Sign in when it is back. |
| "Your session could not be renewed", with the server's reason, if it gave one, and the HTTP status | The server answered the renewal with an error. Sign in again. |

| Message while registering or activating | What to do |
|---|---|
| "Self-service registration is not enabled on this server. Ask your admin for an invite." | Ask for an invitation. |
| "Can't reach the authenticator right now. Make sure your security key is connected." | Usually the browser offers the page no WebAuthn. Check that the browser supports it and that the address starts with `https://` or is `localhost`, then select **Try again**. |
| "Credential creation was declined or cancelled. Try again with your hardware key." | Shown while registering. Select **Try again**. The form keeps what you typed. |
| "This invite link may have expired or already been used." | The invitation could not be loaded. The message above this one gives the reason. If the invitation is no longer valid, ask for a new one. |
| "Your browser does not support WebAuthn. Use a modern browser or switch to PIV activation." | Check that the address starts with `https://` or is `localhost`. If it does, use another browser, or choose **PIV Certificate** if the page offers it. |
| "No supported authentication method available for this invite." | Ask your administrator for an invitation with another method. |
