# Shared Westreach server

Opening `Nimwitz.html` from disk starts a self-contained solo game with NPCs. Use the included Node host for real multiplayer on a trusted local network. Everyone joining one host shares its terrain, resources, players, bot population, claims and faction history. Solo saves stay separate.

## Start a world

Use Node.js 20 or newer, with npm. In the source folder run

```sh
npm ci
npm start
```

The default address is `http://127.0.0.1:3000/`. Open this address in two tabs to try both sides of a faction invitation. Each concurrently open tab gets a distinct survivor. For a new host build after editing client code, regenerate the included HTML using `python3 build.py` and restart Node.

To let other devices on a trusted LAN join, stop the local server and set the listening interface when starting it.

```sh
HOST=0.0.0.0 PORT=3000 npm start
```

In Windows PowerShell use

```powershell
$env:HOST = "0.0.0.0"
$env:PORT = "3000"
npm start
```

Friends on the same network can open `http://<host LAN IP>:3000/` in their browsers. Keep that address consistent to reconnect as the same survivor. Check the host's private-network firewall settings if other devices cannot reach it.

## Persistence and limits

- One process owns one world. The server applies player inputs and runs the shared simulation at 30 steps per second. It sends snapshots 15 times per second. The current limit is 20 simultaneous human players. NPCs thin out as players arrive.
- When the last player disconnects, simulation time stops until someone rejoins. While other players are connected, a disconnected survivor goes offline and their base stays in the world.
- The first tab's character is remembered in browser storage. Additional tabs get temporary separate sessions. Clearing site data or changing browsers loses access to that identity.
- The server writes `.nimwitz/world.json` every 15 seconds and on orderly shutdown. Stop it with Ctrl+C before backing up the directory. Keep the file private because it contains character session keys. Use one process per save directory.
- This development server uses ordinary HTTP and browser session keys. Keep it on a trusted network. It has no account recovery or production abuse controls. Public hosting on Cloudflare is a separate deployment task.

## Checks

Run `npm test` for a standalone check and a live two-client test, including faction membership, private chat, crafting, territory and reconnection after restarting the host. The integration test uses a temporary save directory and an ephemeral loopback port. Run `npm run test:sim` for gameplay checks.
