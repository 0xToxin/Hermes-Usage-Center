# Hermes Usage Center

See what your Hermes agents use, how much of each plan is left, and when it will run out.

A plugin for the Hermes Desktop app. It reads the counters Hermes already keeps on your computer. No extra AI calls and no account.

![Overview](docs/images/overview.png)

*All screenshots use invented data.*

**[Watch the 35-second video](https://github.com/0xToxin/Hermes-Usage-Center/releases/download/v1.0.0/hermes-usage-center.mp4)**

## What you get

- **Status bar:** session and weekly quota for OpenAI, Anthropic and Google Antigravity. Click one for details.
- **Overview:** tokens, requests and estimated cost over 24 hours, 7, 30 or 90 days.
- **Forecast:** when a limit will run out at your current pace, and which provider has the most to spare.
- **Agents, Models, Activity:** who used what, down to a single session.
- **Alerts (optional):** low, critical and used-up quota, resets, forecasts and unusual use. Each can be switched off, and quiet hours are included.
- **Phone view (optional):** a private, read-only page through your own Tailscale network.

| Agents | Models |
|---|---|
| ![Agents](docs/images/agents.png) | ![Models](docs/images/models.png) |

## Install

You need Hermes Desktop and at least one of the three providers signed in through Hermes.

```
hermes plugins install 0xToxin/Hermes-Usage-Center --enable
```

Then:

1. In Terminal, run `hermes gateway restart`. This stops any agent that is working. Quitting the app is not enough, because this service keeps running.
2. In Hermes, open the Plugins page and switch **Usage Center** on. Hermes keeps the desktop part of new plugins off until you do.
3. Choose **Usage Center** in the sidebar.

If the status bar says the plugin is not enabled, repeat step 1 and press **Refresh**.

If you already use `hermes-model-usage-status`, remove it first. This plugin includes a version of it, and you would see every indicator twice.

## Optional: alerts

Alerts go to your phone through [Hermes Mobile](https://hermes-agent.nousresearch.com/docs), which must be paired. To keep checking when Usage Center is closed (macOS):

```
hermes usage-center background on
```

This checks every 5 minutes. Choose your alerts and quiet hours in **Settings**.

## Optional: phone view

You need macOS, and [Tailscale](https://tailscale.com/download) on both your Mac and your phone, signed in to the same account.

```
hermes usage-center phone on
```

It prints the address to open on your phone. Only your own Tailscale login gets in, and the page cannot change anything. It is not on the public internet.

<img src="docs/images/phone.png" alt="Phone view" width="300">

## Commands

| Command | What it does |
|---|---|
| `hermes usage-center status` | Shows what is set up |
| `hermes usage-center collect` | Runs one check now |
| `hermes usage-center background on` / `off` | Background checks |
| `hermes usage-center phone on` / `off` | Phone view |

Run these in a normal Terminal window. Hermes does not let its agents load startup jobs.

## Privacy

- Usage history stays on your computer, in `~/.hermes/usage-center`.
- It stores counters, model and agent names, and session IDs. It does not store conversation text.
- The phone view never receives session IDs. Your Tailscale login is saved only as a hash.
- It contacts your providers to read quotas, using the sign-ins Hermes already has. Alerts, if you use them, are sent through Hermes Mobile.

## Good to know

- **Costs are estimates** at API prices, not what your subscription charges. Models without a known price are marked, not counted as zero.
- **Quotas cover the whole account**, including use outside Hermes. Tokens and costs cover Hermes only.
- **Forecasts need a few readings** before they appear.
- Background checks and phone setup are macOS only for now. The rest has only been tested on macOS.

## Update and remove

```
hermes plugins update usage-center
```

Then run `hermes gateway restart`.

To remove it, turn off the optional parts first:

```
hermes usage-center phone off
hermes usage-center background off
hermes plugins remove usage-center
```

Your history stays in `~/.hermes/usage-center`. Delete that folder if you do not want it.

## Development

`src/` holds the interface and `usage_center/` the Python code. The build uses esbuild and React from a Hermes checkout.

```
node scripts/build.cjs
PYTHONPATH=~/.hermes/hermes-agent python3 -m unittest discover -s tests -t .
UC_PYTHON=python3 node tests/ui.check.cjs
```

Use the Python from your Hermes environment. Tests run on invented data in a temporary folder.

## Credits

The status bar and quota reader are based on [hermes-model-usage-status](https://github.com/krapwoo/hermes-model-usage-status) by Wooho Park (MIT). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Not affiliated with OpenAI, Anthropic, Google or Nous Research.

## License

[MIT](LICENSE)
