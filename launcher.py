#!/usr/bin/env python3
"""Operational entry point for Second Look. Prints what it is doing and exits non-zero on failure."""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SIGNALS = ROOT / "signals"
SITE = ROOT / "sites" / "second-look"
SHOP = ROOT / "sites" / "harbour-hardware"
SITE_SIGNALS = SITE / "signals"
SHOP_SIGNALS = SHOP / "signals"
HOST = "0.0.0.0"
PORT = 8080
SHOP_PORT = 8081


def say(message: str) -> None:
    print(message, flush=True)


def fail(message: str) -> None:
    print(f"error: {message}", file=sys.stderr, flush=True)
    raise SystemExit(1)


def node_major() -> int:
    try:
        out = subprocess.run(["node", "-p", "process.versions.node"], check=True, capture_output=True, text=True)
    except (OSError, subprocess.CalledProcessError) as err:
        fail(f"Node.js 22 or newer is required ({err})")
    version = out.stdout.strip()
    major = int(version.split(".", 1)[0])
    return major


def require_node() -> None:
    major = node_major()
    if major < 22:
        fail(f"Node.js 22 or newer is required. This machine has {major}.")
    say(f"Node.js {major} is present.")


def copy_signals(folder: Path) -> int:
    folder.mkdir(parents=True, exist_ok=True)
    for child in folder.iterdir():
        if child.is_file():
            child.unlink()
    count = 0
    for source in sorted(SIGNALS.glob("*.js")):
        shutil.copy2(source, folder / source.name)
        count += 1
    return count


def sync_signals() -> None:
    if not SIGNALS.is_dir():
        fail(f"Missing signal library at {SIGNALS}")
    desk = copy_signals(SITE_SIGNALS)
    shop = copy_signals(SHOP_SIGNALS)
    if desk == 0 or shop == 0:
        fail("No signal modules to copy into the sites.")
    say(f"Copied {desk} signal modules into each site.")


def js_files() -> list[Path]:
    found: list[Path] = []
    for folder in (SIGNALS, ROOT / "tests", SITE, SHOP):
        if not folder.exists():
            continue
        for path in folder.rglob("*"):
            if not path.is_file():
                continue
            if "runtime" in path.parts:
                continue
            if path.suffix in {".js", ".mjs"}:
                found.append(path)
    return found


def cmd_setup() -> None:
    say("Checking prerequisites.")
    require_node()
    say("No packages to install. The signal library has no runtime dependencies.")


def cmd_lint() -> None:
    say("Syntax-checking our JavaScript.")
    require_node()
    sync_signals()
    for path in js_files():
        result = subprocess.run(["node", "--check", str(path)], capture_output=True, text=True)
        if result.returncode != 0:
            detail = (result.stderr or result.stdout).strip()
            fail(f"{path.relative_to(ROOT)} failed syntax check: {detail}")
    say(f"Syntax check passed for {len(js_files())} files.")


def cmd_test() -> None:
    say("Running signal tests.")
    require_node()
    cmd_lint()
    result = subprocess.run(
        [
            "node",
            "--test",
            "tests/assess.test.mjs",
            "tests/eml.test.mjs",
            "tests/punycode.test.mjs",
            "tests/actions.test.mjs",
            "tests/harbour.test.mjs",
            "tests/interop.test.mjs",
            "tests/source-scan.test.mjs",
        ],
        cwd=ROOT,
    )
    if result.returncode != 0:
        fail("Tests failed.")
    say("Diagnostics: syntax check passed, tests passed, no runtime dependencies, no bundle step yet.")


def serve(folder: Path, port: int, open_as: str) -> None:
    server = ROOT / "scripts" / "serve_site.mjs"
    if not server.is_file():
        fail(f"Missing {server}")
    try:
        subprocess.run(
            ["node", str(server), str(folder), "--host", HOST, "--port", str(port), "--open-as", open_as],
            cwd=ROOT,
            check=True,
        )
    except subprocess.CalledProcessError as err:
        fail(f"The server on {port} stopped ({err.returncode}).")
    except KeyboardInterrupt:
        say("Stopped.")


def cmd_dev() -> None:
    say(f"Serving the desk at http://127.0.0.1:{PORT}/")
    require_node()
    sync_signals()
    serve(SITE, PORT, "127.0.0.1")


def cmd_shop() -> None:
    say(f"Serving the shop at http://localhost:{SHOP_PORT}/")
    require_node()
    sync_signals()
    serve(SHOP, SHOP_PORT, "localhost")


def cmd_serve2() -> None:
    say("Serving Second Look on 127.0.0.1:8080 and Harbour Hardware on localhost:8081.")
    say("Open the shop as localhost so the key cookie does not cross to the desk.")
    require_node()
    sync_signals()
    server = ROOT / "scripts" / "serve_site.mjs"
    desk = subprocess.Popen(
        ["node", str(server), str(SITE), "--host", HOST, "--port", str(PORT), "--open-as", "127.0.0.1"],
        cwd=ROOT,
        start_new_session=True,
    )
    shop = subprocess.Popen(
        ["node", str(server), str(SHOP), "--host", HOST, "--port", str(SHOP_PORT), "--open-as", "localhost"],
        cwd=ROOT,
        start_new_session=True,
    )
    try:
        desk.wait()
        shop.wait()
    except KeyboardInterrupt:
        say("Stopped.")
        desk.terminate()
        shop.terminate()


def cmd_doctor() -> None:
    say("Doctor.")
    require_node()
    base = os.environ.get("OLLAMA_BASE_URL", "")
    say(f"OLLAMA_BASE_URL is {'set' if base else 'unset'}.")
    for label, folder in (("desk", SITE), ("shop", SHOP)):
        present = (folder / "agent-manifest.json").is_file()
        say(f"{label} agent-manifest.json is {'present' if present else 'missing'}.")
    digest = ROOT / "docs" / "runtime.sha256"
    say(f"runtime digest is {'recorded' if digest.is_file() else 'not recorded yet'}.")


def build_network(hocon: Path, manifest: Path, runtime: Path) -> None:
    builder = ROOT / "vendor" / "agentify-website" / "scripts" / "build_network.mjs"
    if not builder.is_file():
        fail(f"Missing the network builder at {builder}")
    result = subprocess.run(
        ["node", str(builder), str(hocon), "--manifest", str(manifest), "--runtime", str(runtime)],
        cwd=ROOT,
    )
    if result.returncode != 0:
        fail(f"The network build failed for {hocon.name}.")


def cmd_build() -> None:
    say("Building both networks with the published builder.")
    require_node()
    sync_signals()
    build_network(SITE / "second_look.hocon", SITE / "agent-manifest.json", SITE / "runtime")
    build_network(SHOP / "harbour_accounts.hocon", SHOP / "agent-manifest.json", SHOP / "runtime")
    say("Both network builds passed.")
    cmd_test()


def cmd_package() -> None:
    say("Packaging both sites into dist/.")
    sync_signals()
    for folder, name in ((SITE, "second-look"), (SHOP, "harbour-hardware")):
        dest = ROOT / "dist" / name
        if dest.exists():
            shutil.rmtree(dest)
        shutil.copytree(folder, dest)
        say(f"Wrote {dest}.")
    say("This command does not upload.")


def cmd_deploy() -> None:
    fire = os.environ.get("SECOND_LOOK_FIRE", "")
    if fire != "fire it":
        fail('Refusing to deploy. Set SECOND_LOOK_FIRE to "fire it" only after you have reviewed the package.')
    say("Deploy is not wired to an account.")
    say("Follow docs/HTTPS.md. Upload dist/second-look and dist/harbour-hardware as two Cloudflare Pages projects.")
    say("No token is read and nothing was uploaded.")


def cmd_ipcheck() -> None:
    denylist = ROOT / "ipcheck.denylist"
    if not denylist.is_file():
        fail("ipcheck.denylist is missing. Add it locally. It is gitignored and is not created for you.")
    say("ipcheck will run against a staged diff once this folder is a git checkout. No checkout yet, so there is nothing staged.")
    fail("Nothing is staged. Stage exact paths before ipcheck can pass.")


def main() -> None:
    commands = {
        "setup": cmd_setup,
        "dev": cmd_dev,
        "shop": cmd_shop,
        "serve2": cmd_serve2,
        "test": cmd_test,
        "lint": cmd_lint,
        "build": cmd_build,
        "doctor": cmd_doctor,
        "package": cmd_package,
        "deploy": cmd_deploy,
        "ipcheck": cmd_ipcheck,
    }
    if len(sys.argv) != 2 or sys.argv[1] not in commands:
        names = ", ".join(commands)
        fail(f"Usage: launcher.py <{names}>")
    commands[sys.argv[1]]()


if __name__ == "__main__":
    main()
