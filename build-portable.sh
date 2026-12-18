#!/bin/sh
# Makes timevalue-portable.html: one file with calc.js inlined, to copy anywhere and open offline.
cd "$(dirname "$0")"
awk '/<script src="calc.js"><\/script>/ { print "<script>"; while ((getline l < "calc.js") > 0) print l; print "</script>"; next } { print }' index.html > timevalue-portable.html
echo "Wrote timevalue-portable.html"
