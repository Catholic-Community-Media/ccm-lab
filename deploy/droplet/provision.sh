#!/usr/bin/env bash
# One-time setup of the CCM droplet (Ubuntu 24.04 x64). Idempotent. Run as root in ONE ssh session from the repo:
#   ssh ccm-droplet-root 'bash -s' < deploy/droplet/provision.sh
set -euo pipefail
NODE_MAJOR=22
PG_MAJOR=18
export DEBIAN_FRONTEND=noninteractive

timedatectl set-timezone America/Chicago
apt-get update -qq && apt-get -y -qq upgrade
apt-get install -y -qq curl ca-certificates rsync ufw unattended-upgrades xz-utils postgresql-common

# 2 GB swap: npm ci and the Next server can briefly need more than 2 GB of RAM.
if ! swapon --show | grep -q /swapfile; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# SSH keys only; firewall allows SSH only (the site goes out through the Cloudflare Tunnel).
printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\n' > /etc/ssh/sshd_config.d/10-ccm.conf
systemctl reload ssh
ufw allow OpenSSH && ufw --force enable

# Deploy user, same authorized key as root.
id ccm >/dev/null 2>&1 || adduser --disabled-password --gecos '' ccm
usermod -aG systemd-journal ccm   # lets deploys/health checks read the site's logs
install -d -m 700 -o ccm -g ccm /home/ccm/.ssh
install -m 600 -o ccm -g ccm /root/.ssh/authorized_keys /home/ccm/.ssh/authorized_keys
install -d -o ccm -g ccm /srv/ccm /srv/ccm/app /srv/ccm/backups
cat > /etc/sudoers.d/ccm <<'SUDO'
ccm ALL=(root) NOPASSWD: /usr/bin/systemctl stop ccm-web.service, /usr/bin/systemctl start ccm-web.service, /usr/bin/systemctl restart ccm-web.service
SUDO
chmod 440 /etc/sudoers.d/ccm && visudo -cf /etc/sudoers.d/ccm

# Node 22 from nodejs.org (checksum-verified), never a distro/NodeSource package.
if ! /opt/node22/bin/node -v 2>/dev/null | grep -q "^v${NODE_MAJOR}\."; then
  cd /tmp; B=https://nodejs.org/dist/latest-v${NODE_MAJOR}.x
  L=$(curl -fsSL "$B/SHASUMS256.txt" | grep -E 'linux-x64\.tar\.xz$'); F=${L##* }
  curl -fsSLO "$B/$F" && echo "${L%% *}  $F" | sha256sum -c -
  rm -rf /opt/node22 && mkdir -p /opt/node22 && tar -xJf "$F" -C /opt/node22 --strip-components 1 && rm "$F"
fi
/opt/node22/bin/node -v

# Postgres 18 from the PGDG repo, localhost only, sized for a 2 GB box.
/usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y
apt-get install -y -qq "postgresql-${PG_MAJOR}"
cat > "/etc/postgresql/${PG_MAJOR}/main/conf.d/ccm.conf" <<'PGCONF'
shared_buffers = 256MB
effective_cache_size = 768MB
work_mem = 8MB
max_connections = 40
PGCONF
systemctl restart postgresql
if [[ ! -s /home/ccm/.db-password ]]; then
  (umask 077; openssl rand -hex 24 > /home/ccm/.db-password); chown ccm:ccm /home/ccm/.db-password
fi
PW=$(cat /home/ccm/.db-password)
sudo -u postgres psql -v ON_ERROR_STOP=1 -q <<SQL
DO \$\$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'ccm') THEN CREATE ROLE ccm LOGIN; END IF;
END \$\$;
ALTER ROLE ccm PASSWORD '${PW}';
SQL
sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='ccm'" | grep -q 1 || sudo -u postgres createdb -O ccm ccm

# cloudflared package (the tunnel itself is attached later with a token from the Cloudflare dashboard).
if ! command -v cloudflared >/dev/null; then
  install -d -m 0755 /usr/share/keyrings
  curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg -o /usr/share/keyrings/cloudflare-main.gpg
  echo 'deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main' > /etc/apt/sources.list.d/cloudflared.list
  apt-get update -qq && apt-get install -y -qq cloudflared
fi

echo "provisioned: $(lsb_release -ds), node $(/opt/node22/bin/node -v), $(psql -V), $(cloudflared --version | head -1)"
free -m
