# The second copy, on a server of our own (AWS)

The live site stays on Vercel. This copy has its own address, its own database and its own keys, so nothing done here can touch a real vote or account.

How it works: a push to the branch `aws-copy` makes GitHub build one package (`.github/workflows/aws-copy.yml`). The server looks for a new package every two minutes and starts it. GitHub holds no key to the server, and the server can only read packages. Who made the push does not matter.

| File | What it does |
|---|---|
| `/Dockerfile` | builds the package |
| `compose.yml` | runs one copy of the website per processor, behind the front door |
| `Caddyfile` | the front door: https, and the visitor's real address (also behind Cloudflare) |
| `install.sh` | prepares a new Ubuntu 24.04 server |
| `update.sh` | fetches and starts the newest package |
| `website.env.example` | the settings the server needs |

## Once

1. **Second database.** Make a new Supabase project in Mumbai. Put its address in a file `.env.awscopy` (never on GitHub) and run `node --env-file=.env.awscopy scripts/migrate.mjs`.
2. **Two public values for GitHub.** Repository settings, Secrets and variables, Actions, Variables: `AWS_COPY_SUPABASE_URL` and `AWS_COPY_SUPABASE_PUBLISHABLE_KEY`, from the second project. Build again afterwards: they are part of the package.
3. **Server.** AWS, region Mumbai (ap-south-1), EC2, Ubuntu 24.04, 64-bit x86, 30 GB disk, an Elastic IP. The security group lets in 80 and 443 from everywhere, and 22 only from EC2 Instance Connect. Require IMDSv2. Set a budget alert first.
4. **Address.** An A record for `vitopia27awstest.protryx.com` with the Elastic IP. The word "test" in the name keeps the copy out of search engines.
5. **Sign-ins.** In Google, add `https://vitopia27awstest.protryx.com/merchvoting/google/back` and `https://vitopia27awstest.protryx.com/auth/google/done` to the redirect addresses. In Cloudflare Turnstile, make a widget for this address.
6. **On the server** (EC2, Connect, in the browser). The token is a GitHub classic token with `read:packages` only; paste it when asked.

```
sudo apt-get update && sudo apt-get install -y docker.io
sudo docker login ghcr.io -u riteshtummalawork
sudo docker create --name files ghcr.io/riteshtummalawork/vitopia-website:aws-copy
sudo docker cp files:/server /root/setup && sudo docker rm files
sudo bash /root/setup/install.sh
sudo nano /opt/vitopia/website.env
sudo /opt/vitopia/update.sh
sudo systemctl enable --now vitopia-update.timer
```

## Afterwards

- **Go back to an older version:** in `/opt/vitopia/.env` set `IMAGE=` to the same name with the commit's full number after the colon, then run `update.sh`. The timer keeps that version until the line is changed back.
- **See what it says:** `sudo docker compose -f /opt/vitopia/compose.yml logs app --tail 100`
- **A change to `compose.yml` or `Caddyfile`** does not reach the server by itself: repeat the `docker create`, `docker cp` and `install.sh` lines of step 6.
- **One server is one point of failure.** Before real traffic: two servers behind a load balancer, and a practice run (`scripts/load-test.mjs`) against this copy only.
- **Moving the live site here** is a decision of its own. It needs the practice run, the live settings, and a change of the address.
