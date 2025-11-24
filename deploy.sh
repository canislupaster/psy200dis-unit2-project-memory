#!/bin/bash
set -euxo pipefail
export $(cat .deployenv | xargs)
pnpm run build
rsync -rchavzP --stats . $REMOTE_USER@$REMOTE_HOST:$REMOTE_PATH --filter="merge .rsync-filter" --exclude="*"
