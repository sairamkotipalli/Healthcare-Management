#!/bin/zsh
# Fills the database with made-up people and visits for a demonstration. Run it on the day of the demo:
# dates are counted from today, and running it again replaces the earlier demo data.
# Needs DEMO_PASSWORD (the password of every demo account) and the database settings in server/.env.
set -eo pipefail
cd "${0:A:h}"
set -a; source ../.env; set +a
: ${DEMO_PASSWORD:?Add DEMO_PASSWORD=... to server/.env first}

address=${${DB_URL#*//}%%\?*}            # host:port/database
host=${${address%%/*}%%:*}
port=${${address%%/*}##*:}; [[ $port == <-> ]] || port=3306
hash=$(htpasswd -niBC 10 x <<< $DEMO_PASSWORD | cut -d: -f2 | head -1)

photos=${UPLOAD_DIR:-../uploads}
mkdir -p $photos
for f in demo-photos/*.jpg; do cp $f $photos/profile_demo-${f:t}; done

names=(demo-photos/*.jpg(:t:r))
python3 demo_data.py "$hash" "${(j:,:)names}" \
  | MYSQL_PWD=$DB_PASSWORD mysql -h $host -P $port -u $DB_USERNAME ${address##*/}
echo "Demo data loaded into ${address##*/}."
