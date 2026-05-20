import subprocess
import sys
import os

if __name__ == "__main__":
    port = os.environ.get("PORT", "5173")
    subprocess.run(
        ["pnpm", "--filter", "@workspace/eden-novel", "run", "dev"],
        env={**os.environ, "PORT": port},
        check=True,
    )
