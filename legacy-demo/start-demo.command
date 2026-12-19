#!/bin/bash
# Double-click to run the FactoryFix demo on this Mac.
cd "$(dirname "$0")"
PORT=8765
echo "FactoryFix demo running at:"
echo "  Website:          http://localhost:$PORT/"
echo "  Client portal:    http://localhost:$PORT/client/"
echo "  Admin portal:     http://localhost:$PORT/admin/"
echo "  Employee portal:  http://localhost:$PORT/employee/"
echo "Close this window to stop the demo."
( sleep 1; open "http://localhost:$PORT/" ) &
python3 -m http.server $PORT
