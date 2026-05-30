#!/usr/bin/env python3
"""Hook: Runs after Claude finishes a task - checks for errors based on project type."""

import subprocess
import os
from pathlib import Path

def run(cmd, desc):
    """Run command and return True if successful."""
    print(f"Checking {desc}...")
    result = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    if result.returncode == 0:
        print(f"  ✅ {desc} passed")
        return True
    else:
        print(f"  ⚠️  {desc} has errors:")
        for line in result.stdout.strip().split('\n')[:10]:
            print(f"     {line}")
        if result.stderr.strip():
            for line in result.stderr.strip().split('\n')[:5]:
                print(f"     {line}")
        return False

def detect_project_type():
    """Detect project type based on files in current directory."""
    cwd = Path.cwd()

    if (cwd / "pyproject.toml").exists() or (cwd / "setup.py").exists() or (cwd / "requirements.txt").exists():
        return "python"
    if (cwd / "package.json").exists():
        return "nodejs"
    if (cwd / "go.mod").exists():
        return "go"
    if (cwd / "Cargo.toml").exists():
        return "rust"
    if (cwd / "Dockerfile").exists() or (cwd / "docker-compose.yml").exists():
        return "docker"
    return "unknown"

def main():
    print("Running post-task checks...")

    project_type = detect_project_type()
    print(f"Detected project type: {project_type}")

    passed = True

    if project_type == "python":
        # Try ruff first (fastest), then pylint, then flake8
        if run("ruff check .", "Ruff"):
            pass
        elif run("pylint **/*.py", "Pylint"):
            pass
        elif run("flake8", "Flake8"):
            pass

        # Type check with mypy
        if (Path.cwd() / "mypy.ini").exists() or (Path.cwd / "pyproject.toml").exists():
            run("mypy .", "MyPy type check")

    elif project_type == "nodejs":
        if (Path.cwd() / "package.json").exists():
            passed &= run("npm run lint 2>/dev/null || npx eslint .", "ESLint")
        if (Path.cwd() / "tsconfig.json").exists():
            passed &= run("npx tsc --noEmit --quiet", "TypeScript")

    elif project_type == "go":
        passed &= run("golangci-lint run ./...", "golangci-lint")
        passed &= run("go build ./...", "Go build")

    elif project_type == "docker":
        if (Path.cwd() / "Dockerfile").exists():
            passed &= run("hadolint Dockerfile", "Hadolint")

    else:
        print("Unknown project type - no checks run")

    print("✅ Hook on-stop complete")
    return 0 if passed else 1

if __name__ == "__main__":
    exit(main())
