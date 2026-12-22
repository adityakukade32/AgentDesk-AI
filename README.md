# AgentDesk AI | Studio invoicing

[Try the live demo](https://adityakukade32.github.io/AgentDesk-AI/)

A portfolio demo for a small photography studio. Use fictional details only. No account, external packages or model key required for the default workflow.

## Run on a Mac or Linux machine

Install Node.js 22 or newer. Open Terminal in the unzipped project folder and run

    npm test
    npm start

Open http://localhost:3000. Opening index.html directly will not load the JavaScript modules.

## One-minute walkthrough

1. Start with Reset demo. Find overdue invoices shows three invoices worth ₹59,500. The five unpaid invoices total ₹1,00,000.
2. Run Draft overdue reminders twice. The second run adds no duplicates.
3. Select Approvals, Review and edit the message. Pick a date and choose Approve & schedule.
4. Download the calendar event or open an email draft. The user still needs to import the event or send the email. Sample addresses use example.com.
5. Mark the ₹32,000 invoice paid. Outstanding becomes ₹68,000. Check Activity and export the filtered invoice ledger as CSV.

## Implementation

- dist/core.js defines invoice rules, date handling, seed data, filters, reminders and the allowed model output.
- dist/app.js renders the UI, handles commands, records activity and saves the ledger under agentdesk.studio.v1 in localStorage. Dates follow the device clock. Money uses whole INR.
- server.js serves the site and optionally relays command text to OpenAI. Tests use an injected provider stub, so they incur no API costs.
- tests/agent.test.js exercises the filters, totals, duplicate suppression, authorization and rejection of unsupported model actions.

The model classifies one request into a predefined action and filter. The app selects records, calculates totals and fills message templates. The model cannot directly send mail, approve a draft or mark an invoice paid. For a specific client use the exact invoice ID. Unsupported or ambiguous phrases can produce a broader selection than intended. Review every draft.

## Deployment options

GitHub Pages serves the docs folder on main. Copy changes from dist into docs before publishing updates. For other static hosting, publish dist as the root with no build command. This supports Rules mode and optional on-device AI where the browser exposes LanguageModel. Click Rules mode and select Enable on-device AI to try it. Browser support, model downloads and JSON validity vary.

For server inference deploy the project root to a Node host with npm start or use the included Dockerfile. Configure the following as runtime secrets on the host, never in dist or Git.

- OPENAI_API_KEY is your own provider key. API usage may incur charges.
- ACCESS_CODE is a separate random private code of at least 16 characters. Generate one with openssl rand -hex 24.
- MODEL optionally overrides gpt-4.1-mini. Select a Chat Completions model supporting JSON object responses.
- PORT defaults to 3000.

For local testing put the variables in a private .env file, one NAME=value per line, then run node --env-file=.env server.js. Choose Rules mode, enter the ACCESS_CODE and connect. Only the typed command goes to the provider. The server checks the access code and limits model calls to 12 per minute per process. Use HTTPS for remote deployments and set provider spending limits. The public static deployment does not run this relay.

    docker build -t agentdesk .
    docker run --rm -p 3000:3000 --env-file .env agentdesk

## Scope

This is a single-browser demo. Clearing site data removes the ledger. No shared account database, background notifications, Google OAuth or payment processing is included. Before using actual customer records, add individual authentication, durable per-user storage, backups and access controls. Model integrations require testing with the selected browser or provider.
