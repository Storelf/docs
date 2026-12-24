"""Publish the checked site to Vercel: upload the files Vercel does not have yet, then deploy them.

Usage: publish.py SITE_FOLDER COMMIT   (VERCEL_TOKEN, VERCEL_ORG_ID and VERCEL_PROJECT_ID in the environment)
"""

from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import sys
import time
import urllib.error
import urllib.request

API = "https://api.vercel.com"
TOKEN, TEAM, PROJECT = (os.environ.get(name) or sys.exit(f"{name} is not set") for name in ("VERCEL_TOKEN", "VERCEL_ORG_ID", "VERCEL_PROJECT_ID"))


def call(method, path, body=None, headers=None, attempts=4):
    request = urllib.request.Request(f"{API}{path}{'&' if '?' in path else '?'}teamId={TEAM}", data=body, method=method)
    request.add_header("Authorization", f"Bearer {TOKEN}")
    for name, value in (headers or {}).items():
        request.add_header(name, value)
    for attempt in range(1, attempts + 1):
        try:
            with urllib.request.urlopen(request, timeout=60) as answer:
                return json.loads(answer.read() or b"{}")
        except urllib.error.HTTPError as error:
            detail = json.loads(error.read() or b"{}").get("error", {})
            if detail.get("code") == "missing_files":
                return {"missing": detail["missing"]}
            if error.code < 500 and error.code != 429 or attempt == attempts:
                sys.exit(f"Vercel API {method} {path.split('?')[0]}: {error.code} {detail.get('code', '')} {detail.get('message', '')}")
        except (urllib.error.URLError, TimeoutError) as error:
            if attempt == attempts:
                sys.exit(f"Vercel API {method} {path.split('?')[0]}: {error}")
        time.sleep(3 * attempt)


def main():
    site, commit = Path(sys.argv[1]), sys.argv[2]
    config = json.loads((site / "vercel.json").read_text())
    contents, files = {}, []
    for path in sorted(site.rglob("*")):
        if path.is_file():
            data = path.read_bytes()
            digest = hashlib.sha1(data).hexdigest()
            contents[digest] = data
            files.append({"file": path.relative_to(site).as_posix(), "sha": digest, "size": len(data)})
    request = json.dumps({
        "name": "storelf-docs",
        "project": PROJECT,
        "target": "production",
        "meta": {"sourceCommit": commit},
        "projectSettings": {key: config[key] for key in ("framework", "installCommand", "buildCommand", "outputDirectory")},
        "files": files,
    }).encode()

    def deploy():
        # Not sent twice on a lost answer: that would make a second deployment.
        return call("POST", "/v13/deployments", request, {"Content-Type": "application/json"}, attempts=1)

    def upload(digest):
        call("POST", "/v2/files", contents[digest], {"Content-Type": "application/octet-stream", "x-vercel-digest": digest})

    deployment = deploy()
    if "missing" in deployment:
        print(f"Uploading {len(deployment['missing'])} of {len(contents)} files")
        with ThreadPoolExecutor(8) as pool:
            list(pool.map(upload, deployment["missing"]))
        deployment = deploy()
        if "missing" in deployment:
            sys.exit(f"Vercel still misses {len(deployment['missing'])} files after the upload")
    print(f"Vercel deployment {deployment['id']} for {commit}")

    for _ in range(90):
        deployment = call("GET", f"/v13/deployments/{deployment['id']}")
        if deployment["readyState"] == "READY":
            print(f"Ready at https://{deployment['url']}")
            return
        if deployment["readyState"] in ("ERROR", "CANCELED"):
            sys.exit(deployment.get("errorMessage") or deployment["readyState"])
        time.sleep(5)
    sys.exit("Timed out waiting for the deployment")


if __name__ == "__main__":
    main()
