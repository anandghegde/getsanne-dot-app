#!/usr/bin/env bash
# Provisions a fresh Linode instance (Debian/Ubuntu) to host the Sanne site
# with Caddy, which serves the static build and handles HTTPS automatically.
# This is a one-time setup step; ongoing deploys happen from
# `.github/workflows/site.yml` via rsync over SSH.
#
# Usage (run as root on the target Linode instance):
#
#   scp deploy/setup-linode.sh deploy/Caddyfile root@<linode-ip>:/tmp/
#   ssh root@<linode-ip> \
#     "DOMAIN=example.com DEPLOY_USER=deploy bash /tmp/setup-linode.sh"
#
# Prerequisites: DNS A/AAAA record for DOMAIN already pointed at this
# instance's IP (Caddy needs that to succeed at issuing a certificate).
#
# After this script finishes, add the following to the GitHub repository
# (Settings -> Secrets and variables -> Actions):
#   Variables: LINODE_HOST (this instance's IP or hostname)
#              LINODE_USER (= $DEPLOY_USER, "deploy" by default)
#              LINODE_DEPLOY_PATH (= /var/www/getsanne-dot-app/current)
#              LINODE_SITE_URL (= https://example.com)
#   Secret:    LINODE_SSH_KEY (the private key printed at the end of this
#              script's output)
#
# Once LINODE_HOST is set, the "build-linode" / "deploy-linode" jobs in
# .github/workflows/site.yml stop being skipped and start deploying dist/ to
# this instance on every push to main, in addition to (not instead of) the
# existing GitHub Pages deploy.
set -euo pipefail

DOMAIN="${DOMAIN:?Set DOMAIN=yourdomain.tld}"
DEPLOY_USER="${DEPLOY_USER:-deploy}"
DEPLOY_PATH="${DEPLOY_PATH:-/var/www/getsanne-dot-app/current}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "==> Installing Caddy"
apt-get update -y
apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl gnupg rsync
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
  | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
  > /etc/apt/sources.list.d/caddy-stable.list
apt-get update -y
apt-get install -y caddy

echo "==> Creating deploy user and site directory"
id -u "$DEPLOY_USER" &>/dev/null || useradd --create-home --shell /bin/bash "$DEPLOY_USER"
mkdir -p "$DEPLOY_PATH"
chown -R "$DEPLOY_USER":"$DEPLOY_USER" "$(dirname "$DEPLOY_PATH")"

echo "==> Writing Caddyfile for $DOMAIN"
sed -e "s#{{DOMAIN}}#$DOMAIN#" \
    -e "s#/var/www/getsanne-dot-app/current#$DEPLOY_PATH#g" \
  "$SCRIPT_DIR/Caddyfile" > /etc/caddy/Caddyfile
systemctl reload caddy 2>/dev/null || systemctl restart caddy
systemctl enable caddy

echo "==> Generating an SSH deploy key for GitHub Actions"
sudo -u "$DEPLOY_USER" mkdir -p "/home/$DEPLOY_USER/.ssh"
KEY_PATH="/home/$DEPLOY_USER/.ssh/github-actions-deploy"
if [ ! -f "$KEY_PATH" ]; then
  sudo -u "$DEPLOY_USER" ssh-keygen -t ed25519 -N "" -f "$KEY_PATH" -C "github-actions@getsanne-dot-app"
  sudo -u "$DEPLOY_USER" bash -c "cat '$KEY_PATH.pub' >> /home/$DEPLOY_USER/.ssh/authorized_keys"
  chmod 700 "/home/$DEPLOY_USER/.ssh"
  chmod 600 "/home/$DEPLOY_USER/.ssh/authorized_keys"
fi

if command -v ufw &>/dev/null; then
  echo "==> Opening firewall for SSH/HTTP/HTTPS"
  ufw allow OpenSSH || true
  ufw allow 80/tcp || true
  ufw allow 443/tcp || true
fi

echo
echo "======================================================================"
echo "Done. Next steps:"
echo "  1. Confirm DNS for $DOMAIN points at this instance."
echo "  2. Add the GitHub repo variables/secret described at the top of this"
echo "     script, using the private key below as LINODE_SSH_KEY:"
echo "======================================================================"
echo
cat "$KEY_PATH"
