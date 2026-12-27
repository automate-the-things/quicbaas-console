# Certificates and trust: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

**Certificates** operates the server's certificate authority (CA). **Trust** manages cross-signed
roots, issuer import and DNS publication. **Bootstrap** tests how a client can first obtain a server's
CA bundle.

## Before you start

- Sign in ([sign-in](../sign-in/user.md)).
- Use the console in a browser. The desktop application's client does not provide most of these
  functions, and the calls fail there.
- On **Certificates**, reading the CA information, the list and the bundle needs the permission `certs:read`.
  Issuing, signing, verifying and revoking need `certs:generate`.
- The server cannot issue or sign while its barrier is sealed.
- Table search and paging are described in [console-shell](../console-shell/user.md).
- DANE publication needs a server with a DANE publisher. The released server has none; only an application
  that embeds the server can supply one.

## Screens

| Menu entry | Route |
|---|---|
| Certificates | `#/certificates` |
| Trust | `#/trust` |
| Bootstrap | `#/bootstrap` (also **Bootstrap Wizard** on Trust) |

## First run: issue a certificate

1. On **Certificates**, choose **Issue Certificate**.
2. Enter the **Common Name**. It is required.
3. Fill in the organization, organizational unit and country if you need them. Add the DNS names, IP
   addresses and email addresses, separated by commas.
4. Set **Validity (days)**, **Usage** (server, client or both), **Key Algorithm** (ecdsa or rsa) and
   **Key Size**. The form starts with 365 days, server, ecdsa and 0. A size of 0 takes the default.
5. Select **Issue as a CA certificate (sub-CA)** only for a subordinate CA.
6. Choose **Issue**.
7. Save the private key with **Copy** or **Download**. It is shown once and the server does not keep it.
   A click outside the dialog also closes it. The download is one PEM file, named after the common name,
   with the certificate and the private key: protect it.
8. Choose **Done**. The certificate is in the table, unless a filter or the limit of 200 leaves it out.

## Find a certificate

The table shows up to 200 certificates. Set **Common Name Contains**, **Include revoked** (off) and
**Include expired** (on), then choose **Apply Filters**. An expired certificate has an "expired" badge.
A revoked one has no badge: copy its serial number into **Check Revocation Status** to find out. The screen
does not say when more than 200 match, so narrow the filter if a certificate is missing.

**CA Info** shows the CA's own common name, subject, issuer, serial, key, signature algorithm and validity.

## Sign a request

Choose **Sign CSR**, paste the **CSR (PEM)**, set the validity and the usage, and choose **Sign**. The
form starts with 365 days and server. **Copy** copies the certificate, and **Download** saves
`signed-certificate.pem`. The private key stays with the requester.

## Verify, check and revoke

- **Verify Certificate** checks a pasted certificate. A red message means that the certificate is not valid
  or that the check itself failed: read the message.
- **Check Revocation Status** looks up a serial number. If an error message is shown under the
  answer, the status is unknown: repeat the check.
- **Revoke** in a row asks **Revoke Certificate?** It cannot be undone. The row then leaves the table, unless
  **Include revoked** is applied.
- **CRL** generates the revocation list and downloads `ca.crl.pem`. Generate it again after a
  revocation.
- **Bundle** downloads `ca-bundle.pem`, the CA certificates clients must trust.

## Manage trust

- **Cross-Signed Root Pool** lists the cross-signed roots. Open one to see its PEM text and to **Download**
  it.
- **AIA Auto-Import**: paste a certificate chain and choose **Import Issuing CAs**. The number that the
  screen reports is the number of certificates you supplied, not of new issuers.
- **DANE TLSA Publication**: enter the **DNS Name**, the **Port** (443) and the certificate, and choose
  **Publish DANE Records**. The screen reports how many records were published. On the released server this
  always ends in a "not configured" error.

## Try a bootstrap method

1. On **Bootstrap**, choose a method: SPKI pin (selected at first), DANE, Noise or direct.
2. Enter the **Server URL** and what the method needs:

   | Method | Required | Optional |
   |---|---|---|
   | SPKI pin | The SPKI pin: the SHA-256 of the server's public key info, in hex | |
   | DANE | DANE hostname | DNS server, such as `8.8.8.8:53` |
   | Noise | Noise static key: the server's Curve25519 public key, in hex | Bootstrap address, as `host:port` |
   | Direct | Nothing more: it uses the server's automatic method | |

3. Choose **Bootstrap**. The button is off until the required fields are filled.

Direct sends only the server URL, so there is no pin, key or DANE name to check the server against. Use it only
where you already trust the connection. If the server behind this console enforces FIPS, Noise needs a P-256
key, and this screen has no field for one.

The result shows the method, the server URL and, when the browser can compute it, a fingerprint. The
fingerprint is the SHA-256 of the bundle's PEM text, not of a certificate, so do not compare it with a
certificate fingerprint. If a later attempt fails, the earlier result stays on the page below the error.

The screen only confirms that the method returned a bundle. It does not show, download or store the
bundle, and it does not change what the console trusts. The text on the page says that the mechanism
can be rotated or revoked from the Barrier view; that view has no such control.

## Troubleshooting

| What you see | What to do |
|---|---|
| A red alert with the server's message | The request failed. Correct the input or ask the operator |
| A red message at the lower right after **Revoke**, **Bundle** or **CRL** | That action failed. The message disappears after a few seconds |
| A red alert above the table and "No certificates found" | The list could not be read. It does not mean that there are no certificates. Choose **Retry** |
| "Common name is required." or "CSR PEM is required." | Fill in that field |
| "No cross-signed roots configured." | The pool is empty. This is normal unless you cross-sign |
| "Paste at least one PEM-encoded certificate." | The text holds no PEM certificate. Paste the whole chain, with its BEGIN and END lines |
| "Certificate PEM and DNS name are required." | Fill in both fields |
| A "not configured" error from DANE | The server has no DANE publisher. Trying again does not help |
| Issuing or signing fails after a server restart | The barrier may be sealed. Check **Barrier** and unseal it |
| Bootstrap reports an error | Check the URL and the fields of the method, then try again |
