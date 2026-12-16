# SupportFlow AI | Autonomous Customer Support Agency
Umang Shandilya · Course assignment 04.11.2026

## 1. Quick start (Windows)
1. Extract the ZIP to a normal local folder such as `C:\SupportFlow-AI`. Do not run inside the ZIP or a cloud-sync folder.
2. Install Node.js 22 LTS or later if needed: https://nodejs.org/. No npm packages are required for the custom runtime.
3. Double-click `SETUP.bat` (creates `.env`, runs tests). Then double-click `START_AGENCY.bat`. Dashboard: http://127.0.0.1:3000.
4. For an offline demo only, set `MODE=demo` in `.env`, restart, then click **Load demo tickets** and **Run all agents**. See the eight status cards, four draft results, audit, history, CSV export. Approve a draft if desired; this does not send a customer message. Demo is rule-based and NEVER uploads to Google.
5. For PowerShell: `cd C:\SupportFlow-AI` (adjust path); `Copy-Item .env.example .env` only if .env does not exist; `npm test`; `npm start`.

## Existing project upgrade
Stop the old dashboard, extract this archive over the old project folder (keep your existing `.env`), then double-click `ENABLE_LIVE_MODE.bat`. This changes only MODE and preserves the Google URL and secret. The archive intentionally excludes private credentials and previous demo history. The existing Apps Script deployment can be reused.

## 2. Run real AI with your installed Ollama
- Open CMD or PowerShell: `ollama list`. Check `qwen2.5:3b` exists; if missing, `ollama pull qwen2.5:3b`. If Ollama is not running, start its app or `ollama serve` in another terminal. If you already have another compatible JSON-capable model, change `OLLAMA_MODEL`.
- Stop the dashboard with Ctrl+C. Open `.env` in Notepad (`notepad .env`). Set `MODE=live`, keep `OLLAMA_URL=http://127.0.0.1:11434`, and set the installed model name. Start the dashboard again. Click Check Ollama. The live state is separate from demo.
- Add test tickets manually (avoid personal/customer secrets), then click Run all agents. The four model-driven agents (classification, sentiment, reply, QA) use real Ollama calls; collection, knowledge lookup, metrics and PM use deterministic tools. Errors are shown, not silently replaced by simulated AI.
- Individual agent buttons automatically run their prerequisites in dependency order. Project Manager runs the complete pipeline before auditing. For the best demo, add new tickets and click Run all agents. Failed steps can be retried; completed ticket steps are not repeated. No work is a normal status. Drafts need human approval. No outbound customer sending is implemented.
- Do not run the CLI at the same time as the server. Local data is in `data/live/state.json` and `data/demo/state.json`. Back up before deleting. `RUN_ALL_AGENTS.bat` runs a batch when the dashboard is closed. Stop all processes before switching modes.

## 3. Teacher's original repository (required provenance step)
Source: https://github.com/markfulton/ai-employees (Mark Fulton, MIT). The upstream documentation describes separate role folders, schedules, run logs and an installer-generated `.installed.json`. This project is an independent Node/Ollama adaptation of the Chief of Staff and Customer Satisfaction patterns, with eight custom roles. The root `.installed.json` is the custom configuration/manifest, explicitly NOT an upstream installer receipt. Upstream source could not be cloned in the build environment. To satisfy the teacher's original-repository requirement, on your PC run `INSTALL_UPSTREAM.bat` (internet required; review upstream first). It invokes the documented `npx ai-employees hire` installer for both kits. Verify genuine `.installed.json` receipts and upstream self-test results. Review original role files and document your customization mapping in `agents/roles.json`. The custom runtime does not execute the original Claude routines; it implements equivalent support workflow roles. If the teacher requires execution of original routines, follow the upstream kit's INSTALL-PROMPT.md in a supported harness separately and record the result. Do not claim this has already happened.

## 4. Google Sheet + daily email setup (required for final submission)
1. Create a Google Sheet named **SupportFlow AI Ledger**. Copy its ID (between `/d/` and `/edit` in its URL).
2. In the sheet choose Extensions > Apps Script. Replace Code.gs with the supplied `google-apps-script/Code.gs`, save.
3. In Apps Script Project Settings > Script properties add `SHEET_ID` = sheet ID, `BRIDGE_SECRET` = a long random value, `REPORT_EMAIL` = your inbox email (comma-separated for multiple recipients). Generate a random secret in PowerShell with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Never publish the secret.
4. Select `setupAgency` in the function dropdown, click Run and authorize. It creates Agent Ledger and hidden metadata sheets, and a daily email trigger (around 6 PM Riga time). Google may execute during the hour rather than at an exact minute.
5. Deploy > New deployment > Web app. Execute as Me; access Anyone (the script authenticates every request with the shared secret). If your organization's policies disallow this, use an approved Google deployment/account. Copy the `/exec` URL.
6. Stop the dashboard. In `.env` set `MODE=live`, `GOOGLE_WEB_APP_URL` to that URL and `GOOGLE_SECRET` to the SAME bridge secret. Restart. Add a test ticket and Run all agents. Check Project Manager and the Google Sheet. The four required ledger columns are exact. Each run row has a unique ID in hidden metadata to reduce duplicate uploads; the retry button resends unsynced rows. A sync confirms ledger response, not email delivery.
7. In Apps Script manually run `sendDailyBrief` once for evidence (the daily trigger otherwise sends automatically). Check inbox/spam and Apps Script Executions. A successful send attempt is limited to once per Riga calendar day; if you need to retest on the same day, delete LAST_EMAIL_DATE from Script properties first. Do not fabricate email screenshots.
8. For changes to Code.gs, Deploy > Manage deployments > Edit > New version > Deploy. Keep the `/exec` URL.

## 5. Daily autonomous execution
Open Windows PowerShell in this project folder and run `powershell -NoProfile -ExecutionPolicy RemoteSigned -File .\REGISTER_DAILY_TASK.ps1` (unblock the downloaded script if Windows requires it: `Unblock-File .\REGISTER_DAILY_TASK.ps1; Unblock-File .\scripts\daily.ps1`). Task Scheduler creates a 9 AM local daily run. The PC and Ollama must be available; the task uses the local dashboard API when running, otherwise the CLI. Verify task history and logs. If Node is not on the scheduled user's PATH, edit the task to use the full Node executable path. The Google email trigger runs in the cloud and reports the latest synchronized snapshot even if your PC is off. An empty day is explicitly reported.

## 6. GitHub and Vercel teacher dashboard
- Create a GitHub repository, upload project files including hidden `.installed.json` and `.github/workflows/agency.yml`. Do not upload `.env`, `data/`, or secrets. Add genuine installer receipts after reviewing/redacting local personal paths if necessary. GitHub Actions runs tests and an optional daily bridge health check; it does NOT access local Ollama.
- In GitHub Settings > Secrets and variables > Actions add `GOOGLE_WEB_APP_URL` and `GOOGLE_SECRET` for bridge check.
- Import the repo in Vercel, select Other framework, output directory `public`, no build command. In Vercel Settings > Environment Variables set `GOOGLE_WEB_APP_URL` and `GOOGLE_SECRET` for Production; redeploy. The public read-only dashboard pulls a sanitized metrics snapshot and recent agent activity via server-side API. Dashboard timestamps display Europe/Riga. It never includes ticket messages or reply drafts; keep the local control dashboard private. If required, enable Vercel access protection. Cloud does not run local agents or directly contact localhost. The teacher can monitor synchronized agent status and aggregate metrics, not execute jobs remotely.
- Share actual Vercel URL, the actual Google Sheet URL (Viewer permissions for teacher), and the GitHub repository URL. Live URLs cannot be generated without your own accounts.

## 7. Submission contents and evidence
See `submission/Agency_Plan.pdf`, `submission/SupportFlow_AI_Presentation.pptx`, `submission/TEST_RESULTS.txt`, `submission/RECORDING_GUIDE.md`. The test evidence is a real local rule-based demo, not real model, Google, deployment, or video evidence. Record the real workflow after completing steps 2–6. Fill in actual links in `submission/SUBMISSION_LINKS.md`.

## Limitations and checks
Academic prototype, not a production support desk. Sample knowledge-base policies are fictional and must be replaced by your own approved policies for real customers. Local files are plaintext; no multi-user login or remote admin is implemented. Keep one runtime process per state directory. The model may make errors; human approval is mandatory. Google Apps Script / Vercel / Windows / actual Ollama execution require your account and PC. Google write operations are not fully transactional across the ledger and hidden IDs; a partial Google failure can require manual reconciliation. Cloud view shows last sync, not instantaneous local changes. No real customer replies are sent.
