# Safe local setup (Windows PowerShell)

## Protect your existing project first

Do not delete or overwrite the current backend folder. Extract this archive into a separate folder, for example:

`C:\Users\ALICOM\Desktop\AI-Business-OS-Backend`

Keep your existing backend folder and its `.env` unchanged until you have verified the new folder locally.

## Reuse your existing environment file safely

If your old backend folder is `C:\Users\ALICOM\Desktop\project`, copy its `.env` into the new folder using PowerShell:

```powershell
Copy-Item "C:\Users\ALICOM\Desktop\project\.env" "C:\Users\ALICOM\Desktop\AI-Business-OS-Backend\.env"
```

This copies the file; it does not modify the original. Never paste `.env` contents into chat or commit it to Git.

If you do not have an existing `.env`, copy `.env.example` to `.env` and fill it locally. Do not use the placeholder secrets as real credentials.

## Install and run

```powershell
cd C:\Users\ALICOM\Desktop\AI-Business-OS-Backend
npm install
npm test
npm run dev
```

The API defaults to port 4000. MongoDB must be reachable from this machine. Order stock transactions require MongoDB running as a replica set (MongoDB Atlas supports this).

## Before production

Read `BACKEND-FEATURE-MAP.md`, `README.md`, and `docs/PROVIDER-SETUP-GUIDE.md`. Complete provider approvals, security review, monitoring, webhook retry/queue handling, backups, restore testing and live end-to-end tests before accepting real customer traffic.
