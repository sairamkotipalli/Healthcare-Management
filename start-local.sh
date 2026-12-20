#!/bin/zsh
# Starts the API (8080) and the website (3000). Ctrl+C stops both.
# If a private MySQL folder exists (HEALTHCARE_MYSQL_HOME, with my.cnf and client.cnf), starts that as well.
set -e
cd "${0:A:h}"
DB=${HEALTHCARE_MYSQL_HOME:-$HOME/Projects/healthcare-mysql}
export JAVA_HOME=$(/usr/libexec/java_home -v 17)

[[ ! -f $DB/my.cnf ]] || mysqladmin --defaults-extra-file=$DB/client.cnf ping >/dev/null 2>&1 || mysqld --defaults-file=$DB/my.cnf --daemonize
[[ -d web/node_modules ]] || (cd web && npm ci)
(cd web && npm run build)
(cd server && mvn -q package -Dmaven.test.skip=true)

set -a; source server/.env; set +a
trap 'kill 0' EXIT INT TERM
(cd server && exec $JAVA_HOME/bin/java -jar target/*SNAPSHOT.jar) &
(cd web && exec npm start) &
wait
