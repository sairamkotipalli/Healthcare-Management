#!/bin/zsh
# Starts MySQL (port 3307), the API (8080) and the website (3000). Ctrl+C stops the API and website.
set -e
cd "${0:A:h}"
DB=${HEALTHCARE_MYSQL_HOME:-$HOME/Projects/healthcare-mysql}
export JAVA_HOME=$(/usr/libexec/java_home -v 17)

mysqladmin --defaults-extra-file=$DB/client.cnf ping >/dev/null 2>&1 || mysqld --defaults-file=$DB/my.cnf --daemonize
[[ -d client/node_modules ]] || (cd client && PUPPETEER_SKIP_DOWNLOAD=1 npm install)
(cd server && mvn -q package -Dmaven.test.skip=true)

set -a; source server/.env; set +a
trap 'kill 0' EXIT INT TERM
(cd server && exec $JAVA_HOME/bin/java -jar target/*SNAPSHOT.jar) &
(cd client && exec npm start) &
wait
